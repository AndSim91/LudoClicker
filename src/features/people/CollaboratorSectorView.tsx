import { usePhoneBack } from "../../shared/usePhoneBack";
import { useMemo, useState } from "react";
import { Icon, type IconName } from "../../components/common/Icon";
import { ProgressBar } from "../../components/common/ProgressBar";
import { EquipmentConditionBar } from "../../components/equipment/EquipmentConditionBar";
import { getCollaboratorAssignmentLabel } from "../../content/collaboratorRoles";
import {
  isAgonistCourseUnlocked,
  isAthleticPreparationUnlocked,
  isCourseXUnlocked,
  isSISTechnicianCourseUnlocked,
  isTechnicalArenaUnlocked,
} from "../../content/upgrades";
import { AGONIST_COURSE_ID } from "../../content/forms";
import type { GymRarityCounts } from "../../content/gymStages";
import { getTrainingPhase } from "../../game/teacherTrainingFlow";
import { GAME_CONFIG } from "../../game/config";
import { useGameStateSlices } from "../../game/GameStateContext";
import { useGameTime, useGameTimeSource } from "../../game/GameTimeContext";
import { getCollaboratorAssignmentCounts, getInstructorPendingReleaseIds } from "../../game/collaboratorManagement";
import { getEquipmentAutomaticRepairTarget } from "../../game/equipment";
import { hasGadgetRuntimeWork } from "../../game/gadgetEconomy";
import { getSchoolYear, isSummerBreak } from "../../game/calendar";
import { isAnnualTeachingExhausted } from "../../game/memberGroups";
import {
  selectActiveEmail,
  selectAthleticPreparationInstructorIds,
} from "../../game/selectors";
import type {
  Collaborator,
  CollaboratorMasteryRole,
  FormId,
  GameState,
} from "../../game/types";
import { CollaboratorSectorPanel } from "./CollaboratorSectorPanel";
import {
  getCollaboratorAutomationPresentation,
  getEmailAutomationPresentation,
  getSocialContentAutomationPresentation,
} from "./collaboratorAutomationPresentation";
import {
  getFormCoverageCounts,
  getInstructorCoverageForms,
  getInstructorTeachingEntries,
  getInternalInstructorCourseEntries,
  getTechnicianCourseEntries,
} from "./instructorGroupPresentation";
import { FormCoverageMap } from "./FormPathMap";
import { getFormActivity } from "./formActivity";
import { InstructorCoverageTable } from "./InstructorCoverageTable";
import { AgonistCourse, AthleticPreparation } from "./InstructorTrainingRow";
import { InstructorScene } from "./InstructorScene";
import { getSceneStudentCount, getSceneWeaponShares } from "./instructorLesson";
import { lessonRoster } from "./lessonRoster";
import { getTechnicianCourseDefinitions, getTrainingDefinitions } from "./trainingOptions";
import { AvailableCoursesButton } from "./AvailableCoursesButton";
import { OndeSectorBody } from "./OndeSectorBody";
import { PhoneCoursePlanner, type PhoneCourseActions } from "./PhoneCoursePlanner";
import { QuickTeacherTraining } from "./QuickTeacherTraining";
import { useQuickTrainingPreviews } from "./useQuickTrainingPreviews";
import { SectorMasteryIndicator } from "./SectorMasteryIndicator";
import { GadgetRevenueRanking } from "./GadgetRevenueRanking";
import { useOutlookTheme } from "../../shared/useOutlookTheme";

const STANDARD_ROLES: readonly CollaboratorMasteryRole[] = [
  "writing",
  "events",
  "equipment",
];
const ignoreAutomaticTeachingToggle = () => undefined;
// The Redazione before it becomes Social (15 collaborators).
const EDITORIAL_DESCRIPTION = "Un lavoro duro che avviene dietro ad una scrivania";

const ROLE_PRESENTATION: Record<
  CollaboratorMasteryRole,
  { icon: IconName; description: string }
> = {
  writing: {
    icon: "megaphone",
    description: "Post, video e follower. Qualcuno prima o poi risponderà anche ai PM.",
  },
  events: {
    icon: "calendar",
    description: "Portano le spade fuori nei parchi e a volte tornano con nuovi allievi.",
  },
  equipment: {
    icon: "wrench",
    description: "Riparano le spade. O almeno ci provano.",
  },
  instructor: {
    icon: "people",
    description: "Insegnano le Forme e preparano gli agonisti. Con infinita pazienza.",
  },
  gadget: {
    icon: "gift",
    description: "Inventano, collaudano, fanno esplodere e vendono i Gadget della scuola.",
  },
};

function StaffingStepper({
  label,
  actual,
  target,
  available,
  locked,
  onIncrement,
  onDecrement,
}: {
  label: string;
  actual: number;
  target: number;
  available: number;
  locked: boolean;
  onIncrement: () => void;
  onDecrement: () => void;
}) {
  const transitioning = !locked && actual !== target;
  return (
    <div className="sector-staffing-stepper" aria-label={`Collaboratori in ${label}`}>
      <button
        type="button"
        onClick={onDecrement}
        disabled={locked || target <= 0}
        aria-label={`Riduci collaboratori in ${label}`}
      >
        <Icon name="minus" />
      </button>
      <span>
        <strong>{actual}</strong>
        {transitioning ? <small>→ {target}</small> : null}
      </span>
      <button
        type="button"
        onClick={onIncrement}
        disabled={locked || available <= 0}
        aria-label={`Aumenta collaboratori in ${label}`}
      >
        <Icon name="plus" />
      </button>
    </div>
  );
}

function StandardSectorCard({
  state: stateOverride,
  role,
  actual,
  target,
  available,
  locked,
  now,
  onIncrement,
  onDecrement,
  onOpen,
}: {
  state?: GameState;
  role: CollaboratorMasteryRole;
  actual: number;
  target: number;
  available: number;
  locked: boolean;
  now: number;
  onIncrement: () => void;
  onDecrement: () => void;
  onOpen: () => void;
}) {
  const state = useGameStateSlices(
    [
      "acquisitionEvents",
      "automation",
      "collaboratorManagement",
      "collaborators",
      "contacts",
      "emails",
      "equipment",
      "gadgets",
      "network",
      "player",
      "school",
      "unlocks",
      "upgrades",
    ],
    stateOverride,
  );
  const outlook = useOutlookTheme();
  const label = getCollaboratorAssignmentLabel(role, state.unlocks.social);
  const assigned = state.collaborators.filter((collaborator) => collaborator.assignment === role);
  const activeEmail = selectActiveEmail(state);
  let representative = assigned[0];
  if (role === "events") {
    const nextEvent = [...state.acquisitionEvents]
      .filter((event) => event.status === "running" && event.collaboratorId)
      .sort((a, b) => a.resolvesAt - b.resolvesAt)[0];
    representative = nextEvent
      ? state.collaborators.find((collaborator) => collaborator.id === nextEvent.collaboratorId) ?? representative
      : representative;
  }
  const activity = representative
    ? getCollaboratorAutomationPresentation({
        state,
        collaboratorId: representative.id,
        assignment: role,
        now,
        activeEmail,
      })
    : { title: "In attesa", detail: "Nessuno qui, per ora." };
  const socialActivities = role === "writing" && state.unlocks.social
    ? [
        getSocialContentAutomationPresentation(
          state,
          activeEmail?.status === "writing",
        ),
        getEmailAutomationPresentation(state, activeEmail),
      ]
    : undefined;
  const header = (
    <header>
      <span className="sector-card-icon"><Icon name={ROLE_PRESENTATION[role].icon} /></span>
      <span>
        <h3>{label}</h3>
        <small>{role === "writing" && !state.unlocks.social ? EDITORIAL_DESCRIPTION : ROLE_PRESENTATION[role].description}</small>
      </span>
      <StaffingStepper
        label={label}
        actual={actual}
        target={target}
        available={available}
        locked={locked}
        onIncrement={onIncrement}
        onDecrement={onDecrement}
      />
    </header>
  );
  const manageButton = (
    <button
      type="button"
      className="sector-manage-button"
      aria-label={`Gestisci ${label}`}
      disabled={assigned.length === 0}
      onClick={onOpen}
    >
      Gestisci
      <Icon name="arrowRight" />
    </button>
  );
  if (!outlook) {
    // Modalità Onde (Tavola 4, 06/10): scene, work in progress, then Maestria and Gestisci.
    return (
      <article data-sector={role} className={`collaborator-sector-card has-scene${assigned.length === 0 ? " is-empty" : ""}`}>
        {header}
        <OndeSectorBody
          state={state}
          role={role}
          idle={assigned.length === 0}
          activity={activity}
          socialActivities={socialActivities}
          now={now}
        />
        <footer className="sector-card-foot">
          <SectorMasteryIndicator collaborators={assigned} role={role} />
          {manageButton}
        </footer>
      </article>
    );
  }
  return (
    <article data-sector={role} className={`collaborator-sector-card${assigned.length === 0 ? " is-empty" : ""}${socialActivities ? " has-workstreams" : ""}${role === "gadget" ? " is-gadget-ranking" : ""}`}>
      {header}

      {role === "gadget" ? (
        <GadgetRevenueRanking
          monthlyRevenue={state.gadgets.monthlyRevenue}
          currentMonth={state.school.currentMonth}
          mastery={<SectorMasteryIndicator collaborators={assigned} role={role} />}
        />
      ) : socialActivities ? (
        <div className="sector-card-workstreams">
          {socialActivities.map((workstream, index) => (
            <section
              key={workstream.title}
              className={`sector-card-workstream${workstream.inactive ? " is-inactive" : ""}`}
              aria-label={workstream.inactive
                ? `${workstream.title} inattiva`
                : workstream.title}
            >
              <div className="sector-card-workstream-heading">
                <span>
                  <strong>{workstream.title}</strong>
                  {workstream.detail ? <span>{workstream.detail}</span> : null}
                </span>
                {index === 0
                  ? <SectorMasteryIndicator collaborators={assigned} role={role} />
                  : null}
              </div>
              {workstream.progress === undefined ? (
                <div className="sector-card-waiting"><span /></div>
              ) : (
                <div className="sector-card-progress">
                  <ProgressBar
                    label={workstream.progressLabel ?? workstream.title}
                    value={workstream.progress}
                    durationMs={workstream.durationMs}
                  />
                  <small>{Math.round(workstream.progress)}%</small>
                </div>
              )}
            </section>
          ))}
        </div>
      ) : (
        <>
          <div className="sector-card-activity">
            <span>
              <strong>{activity.title}</strong>
              {activity.detail ? <span>{activity.detail}</span> : null}
            </span>
            <SectorMasteryIndicator collaborators={assigned} role={role} />
          </div>
          {role === "equipment" ? (
            <div className="sector-card-equipment">
              <span className="sector-card-equipment-summary">
                <small>Usura attrezzatura</small>
                <strong>{Math.round(state.equipment.wear)}/100</strong>
              </span>
              <EquipmentConditionBar
                equipment={state.equipment}
                compact
                ariaLabel="Condizione attrezzatura del settore Attrezzatura"
              />
            </div>
          ) : activity.progress === undefined ? (
            <div className="sector-card-waiting" aria-label="Nessuna attività in corso"><span /></div>
          ) : (
            <div className="sector-card-progress">
              <ProgressBar
                label={activity.progressLabel ?? activity.title}
                value={activity.progress}
                durationMs={activity.durationMs}
              />
              <small>{Math.round(activity.progress)}%</small>
            </div>
          )}
        </>
      )}

      {manageButton}
    </article>
  );
}

function InstructorSectorCard({
  state: stateOverride,
  phoneCourses,
  actual,
  target,
  available,
  locked,
  now,
  onIncrement,
  onDecrement,
  onOpen,
  onToggleAutomaticTeaching,
  onQuickTeacherTraining,
}: {
  state?: GameState;
  phoneCourses?: PhoneCourseActions;
  actual: number;
  target: number;
  available: number;
  locked: boolean;
  now: number;
  onIncrement: () => void;
  onDecrement: () => void;
  onOpen: () => void;
  onToggleAutomaticTeaching: (enabled: boolean) => void;
  onQuickTeacherTraining?: (kind: "instructor" | "technician", max?: boolean) => void;
}) {
  const state = useGameStateSlices(
    ["acquisitionEvents", "appearancePurchases", "automation", "collaboratorManagement", "collaborators", "contacts", "equipment", "gadgets", "memberGroups", "network", "school", "unlocks", "upgrades"],
    stateOverride,
  );
  const isPaused = useGameTimeSource()?.isPaused ?? false;
  const courseXUnlocked = isCourseXUnlocked(state.upgrades);
  const { instructors, entries, coverage } = useMemo(() => {
    const nextInstructors = state.collaborators.filter(
      (collaborator) => collaborator.assignment === "instructor",
    );
    const instructorIds = new Set(
      nextInstructors.map((instructor) => instructor.id),
    );
    const nextEntries = getInstructorTeachingEntries({
      contacts: state.contacts,
      collaborators: state.collaborators,
    }, courseXUnlocked).filter((entry) => instructorIds.has(entry.instructorId));
    return {
      instructors: nextInstructors,
      entries: nextEntries,
      coverage: getInstructorCoverageForms(nextInstructors, courseXUnlocked),
    };
  }, [courseXUnlocked, state.collaborators, state.contacts]);
  const sisUnlocked = isSISTechnicianCourseUnlocked(state.upgrades);
  const outlook = useOutlookTheme();
  const formCoverage = useMemo(() => getFormCoverageCounts(instructors), [instructors]);
  const studyingOnlyForms = [...formCoverage.values()].filter((count) =>
    count.instructors === 0 && count.studyingInstructors > 0).length;
  const leaving = useMemo(() => phoneCourses ? getInstructorPendingReleaseIds(state) : undefined, [phoneCourses, state]);
  // Chi può iniziare adesso una Formazione Istruttore (abilitazione o «Impara e abilita»),
  // con lo stesso elenco della colonna Formazione Istruttore.
  const instructorCandidates = useMemo(() => state.unlocks.forms
    ? instructors.filter((instructor) =>
        !(leaving && (leaving.has(instructor.id) || instructor.training || instructor.instructorCourse)) &&
        getTrainingDefinitions(state, instructor, instructor).available.length > 0)
    : [], [instructors, leaving, state]);
  const startableInstructors = instructorCandidates.length;
  // Chi può prenotare adesso un Corso Tecnici SIS: libero, senza prenotazioni, con una Forma da abilitare.
  const technicianCandidates = useMemo(() => sisUnlocked && state.unlocks.forms
    ? instructors.filter((instructor) => !leaving?.has(instructor.id) && !instructor.technicianCourse &&
        !instructor.technicianCourseReservation &&
        getTechnicianCourseDefinitions(instructor, courseXUnlocked).length > 0)
    : [], [courseXUnlocked, instructors, leaving, sisUnlocked, state.unlocks.forms]);
  const quickPreviews = useQuickTrainingPreviews(state, now);
  const quickHighlight = onQuickTeacherTraining
    ? { instructor: quickPreviews.instructor?.formId, technician: quickPreviews.technician?.formId }
    : undefined;
  const prepUnlocked = isAthleticPreparationUnlocked(state.upgrades);
  const activity = useMemo(
    () => getFormActivity(entries, instructors, now),
    [entries, instructors, now],
  );
  const showTechnicians = sisUnlocked || [...formCoverage.values()].some((count) =>
    count.technicians + count.studyingTechnicians > 0);
  const agonistStarred = isAgonistCourseUnlocked(state.upgrades);
  const agonistUnlocked = isTechnicalArenaUnlocked(state.upgrades);
  const studentCount = [...activity.values()].reduce((total, rings) => total + (rings.students?.count ?? 0), 0);
  const maxVisible = getSceneStudentCount(studentCount, state.school.activeMembers, false);
  const studentProfiles = useMemo(
    () => lessonRoster(entries, state.contacts, state.collaborators, maxVisible, state.appearancePurchases),
    [entries, state.contacts, state.collaborators, maxVisible, state.appearancePurchases],
  );
  const staffInTraining = instructors.filter((instructor) =>
    instructor.instructorCourse ||
    instructor.technicianCourse ||
    (instructor.training && getTrainingPhase(instructor.training) === "instructor")
  ).length;
  const technicianCount = instructors.filter((instructor) => (instructor.technicianForms ?? []).length > 0).length;
  // Il campione annuale serve solo per eventuali posti senza un allievo identificabile.
  const needsSample = studentProfiles.length < maxVisible;
  const memberRarityCounts = useMemo(() => {
    const counts: GymRarityCounts = {};
    if (!needsSample) return counts;
    for (const contact of state.contacts) {
      if (contact.status !== "enrolled") continue;
      const rarity = contact.secretLegendaryId ? "secret-legendary" : contact.rarity;
      counts[rarity] = (counts[rarity] ?? 0) + 1;
    }
    for (const group of state.memberGroups ?? []) counts[group.rarity] = (counts[group.rarity] ?? 0) + group.count;
    return counts;
  }, [needsSample, state.contacts, state.memberGroups]);
  const memberWeaponShares = useMemo(
    () => getSceneWeaponShares(needsSample ? [
      ...state.contacts.filter((contact) => contact.status === "enrolled"),
      ...(state.memberGroups ?? []),
    ] : []),
    [needsSample, state.contacts, state.memberGroups],
  );
  const preparationInstructorCount = selectAthleticPreparationInstructorIds(state).size;
  const summerBreak = isSummerBreak(state.school.currentMonth);
  // B2 (Andrea, 13/10): Istruttori fermi perché tutti hanno già fatto il corso dell'anno.
  const annualPause = useMemo(
    () => studentCount === 0 && instructors.length > 0 && isAnnualTeachingExhausted(state),
    [instructors.length, state, studentCount],
  );
  const pauseBand = annualPause ? (
    <p className="instructor-annual-pause" role="status">
      <b>Corsi dell'anno completati.</b> Tutti gli iscritti hanno già seguito il loro corso
      di quest'anno: gli Istruttori riprendono a settembre, con il nuovo anno di corsi.
    </p>
  ) : null;

  const office = onQuickTeacherTraining ? (
    <QuickTeacherTraining
      previews={quickPreviews}
      currentMonth={state.school.currentMonth}
      onStart={onQuickTeacherTraining}
    />
  ) : null;
  // Senza Ufficio formazione, al suo posto il contatore dei corsi che apre il Centro didattico.
  const coursesButton = office && quickPreviews.enabled ? null : (
    <AvailableCoursesButton
      instructors={startableInstructors}
      technicians={technicianCandidates.length}
      showTechnicians={sisUnlocked}
      onOpen={onOpen}
    />
  );

  const lesson = (
    <InstructorScene
      studentsInCourses={studentCount}
      profiles={studentProfiles}
      activeMembers={state.school.activeMembers}
      rarityCounts={memberRarityCounts}
      weaponShares={memberWeaponShares}
      schoolYear={getSchoolYear(state.school.currentMonth)}
      coverage={coverage}
      hasInstructors={instructors.length > 0}
      hasTechnician={technicianCount > 0}
    >
      <span className="sector-scene-chip is-top-left"><b>{studentCount}</b> allievi</span>
    </InstructorScene>
  );

  return (
    <article className={`instructor-sector-card ${outlook ? "is-table" : "is-quadrants"}${phoneCourses ? " phone-courses" : ""}`}>
      {phoneCourses && lesson}
      <header>
        <span className="sector-card-icon is-primary"><Icon name="people" /></span>
        <span className="instructor-sector-title">
          <h3>Istruttori</h3>
          <small>{prepUnlocked
            ? ROLE_PRESENTATION.instructor.description
            : "Gestione forme e corsi attivi dell'Ordine"}</small>
        </span>
        <label className={`instructor-auto-teaching-toggle${state.automation.autoTeachingEnabled ? "" : " is-disabled"}`}>
          <span>
            <strong>Insegnamento automatico</strong>
            <small>{state.automation.autoTeachingEnabled ? "Istruttori e Tecnici attivi" : "Corsi automatici in pausa"}</small>
          </span>
          <input
            type="checkbox"
            aria-label="Insegnamento automatico"
            checked={state.automation.autoTeachingEnabled}
            onChange={(event) => onToggleAutomaticTeaching(event.target.checked)}
          />
        </label>
        <StaffingStepper
          label="Istruttori"
          actual={actual}
          target={target}
          available={available}
          locked={locked}
          onIncrement={onIncrement}
          onDecrement={onDecrement}
        />
      </header>

      {phoneCourses && leaving && (
        <PhoneCoursePlanner
          {...phoneCourses}
          state={stateOverride}
          instructors={instructors}
          candidates={{ instructor: instructorCandidates, technician: technicianCandidates }}
          leaving={leaving}
          previews={quickPreviews}
          onQuickTeacherTraining={onQuickTeacherTraining}
          onOpenCentre={onOpen}
        />
      )}

      {outlook ? (
        <div className={`instructor-sector-body${annualPause ? " is-annual-pause" : ""}`}>
          <div className="instructor-table-scroll">
            {pauseBand}
            <InstructorCoverageTable
              counts={formCoverage}
              activity={activity}
              showTechnicians={showTechnicians}
              courseXUnlocked={courseXUnlocked}
              agonist={agonistUnlocked ? { starred: agonistStarred } : undefined}
            />
          </div>
          <aside className="instructor-sector-side">
            <span className="instructor-side-label">Riepilogo</span>
            <dl className="instructor-summary">
              <div><dt>Forme insegnabili</dt><dd>{coverage.length}{studyingOnlyForms > 0 ? ` (+${studyingOnlyForms})` : ""}</dd></div>
              <div><dt>Allievi in corso</dt><dd>{studentCount}</dd></div>
              <div><dt>Staff in formazione</dt><dd>{staffInTraining}</dd></div>
              <div><dt>Preparazione atletica</dt><dd>{!prepUnlocked ? "Da sbloccare" : preparationInstructorCount > 0 ? (summerBreak ? "Estiva" : "Continuativa") : "In attesa"}</dd></div>
            </dl>
            {!phoneCourses && (coursesButton ?? (
              <>
                <span className="instructor-side-label">Ufficio formazione</span>
                {office}
              </>
            ))}
          </aside>
        </div>
      ) : (
        <div className={`instructor-sector-body${annualPause ? " is-annual-pause" : ""}`}>
          <div className="instructor-sector-map">
            {pauseBand}
            <FormCoverageMap
              counts={formCoverage}
              activity={activity}
              showTechnicians={showTechnicians}
              highlight={quickHighlight}
              trunkAbove={<AgonistCourse status={{
                unlocked: agonistUnlocked,
                starred: agonistStarred,
                ring: activity.get(AGONIST_COURSE_ID)?.students,
              }} />}
              trunkBelow={<AthleticPreparation status={{
                unlocked: prepUnlocked && instructors.length > 0,
                active: preparationInstructorCount > 0,
                summer: summerBreak,
                paused: isPaused,
                instructorCount: preparationInstructorCount,
              }} />}
            />
            <p className="instructor-ring-legend">
              <span className="is-students">Allievi</span>
              <span className="is-instructor-course">Corso Istruttori</span>
              {showTechnicians ? <span className="is-technician-course">Corso Tecnici</span> : null}
              <span className="instructor-ring-legend-counts">
                <b className="is-instructor">{instructors.length}</b> {instructors.length === 1 ? "Istruttore" : "Istruttori"}
                {showTechnicians ? <> · <b className="is-technician">{technicianCount}</b> {technicianCount === 1 ? "Tecnico" : "Tecnici"}</> : null}
              </span>
            </p>
          </div>
          {!phoneCourses && <aside className="instructor-sector-side">
            {lesson}
            {coursesButton ?? (
              <div className="instructor-office">
                <span className="instructor-side-label">Ufficio formazione</span>
                {office}
              </div>
            )}
          </aside>}
        </div>
      )}

      <footer className="sector-card-foot instructor-sector-foot">
        <SectorMasteryIndicator collaborators={instructors} role="instructor" />
        {phoneCourses || coursesButton ? null : <button
          type="button"
          className="instructor-courses-link"
          aria-label={startableInstructors > 0
            ? `Apri ${startableInstructors} Corsi Istruttori disponibili`
            : "Nessun Corso Istruttori disponibile"}
          onClick={onOpen}
          disabled={startableInstructors === 0}
        >
          Corsi Istruttori disponibili · {startableInstructors}
        </button>}
        {!phoneCourses && <button type="button" className="sector-manage-button is-primary" aria-label="Gestisci Istruttori" onClick={onOpen}>
          Gestisci
          <Icon name="arrowRight" />
        </button>}
      </footer>
    </article>
  );
}

export function CollaboratorSectorView({
  page,
  state: stateOverride,
  collaboratorsById,
  onIncrement,
  onDecrement,
  onStartTraining,
  onBookTechnicianCourse,
  onToggleAutomaticTeaching,
  onQuickTeacherTraining,
}: {
  page?: "training" | "staff";
  state?: GameState;
  collaboratorsById: Map<string, Collaborator>;
  onIncrement: (assignment: CollaboratorMasteryRole) => void;
  onDecrement: (assignment: CollaboratorMasteryRole) => void;
  onStartTraining: (personId: string, formId: FormId) => void;
  onBookTechnicianCourse?: (collaboratorId: string, formId: FormId) => void;
  onToggleAutomaticTeaching?: (enabled: boolean) => void;
  onQuickTeacherTraining?: (kind: "instructor" | "technician", max?: boolean) => void;
}) {
  const state = useGameStateSlices(
    ["acquisitionEvents", "automation", "collaboratorManagement", "collaborators", "contacts", "equipment", "gadgets", "network", "school", "unlocks", "upgrades"],
    stateOverride,
  );
  const courseXUnlocked = isCourseXUnlocked(state.upgrades);
  const [openRole, setOpenRole] = useState<CollaboratorMasteryRole | null>(null);
  usePhoneBack(openRole !== null, () => setOpenRole(null));
  const assignmentCounts = useMemo(
    () => getCollaboratorAssignmentCounts(state),
    [state],
  );
  const available = useMemo(
    () => state.collaborators.filter(
      (collaborator) => collaborator.assignment === null,
    ).length,
    [state.collaborators],
  );
  const teachingEntries = useMemo(
    () => getInstructorTeachingEntries({
      contacts: state.contacts,
      collaborators: state.collaborators,
    }, courseXUnlocked),
    [courseXUnlocked, state.collaborators, state.contacts],
  );
  const internalInstructorCourses = useMemo(
    () => getInternalInstructorCourseEntries(
      state.collaborators,
      courseXUnlocked,
    ),
    [courseXUnlocked, state.collaborators],
  );
  const technicianCourses = useMemo(
    () => getTechnicianCourseEntries(
      state.collaborators,
      courseXUnlocked,
    ),
    [courseXUnlocked, state.collaborators],
  );
  const hasTimedWork = state.acquisitionEvents.some((event) => event.status === "running") ||
    teachingEntries.length > 0 ||
    internalInstructorCourses.length > 0 ||
    technicianCourses.length > 0 ||
    (
      state.collaborators.some(
        (collaborator) => collaborator.assignment === "equipment",
      ) && getEquipmentAutomaticRepairTarget(state.equipment) !== undefined
    ) || hasGadgetRuntimeWork(state);
  const now = useGameTime(hasTimedWork, GAME_CONFIG.progressUpdateIntervalMs);
  const targets = state.collaboratorManagement.targets;
  const automaticAssignment = Boolean(state.collaboratorManagement.automaticShares);
  const panelProps = useMemo(() => ({
    collaboratorsById,
    onStartTraining,
    onBookTechnicianCourse,
  }), [collaboratorsById, onBookTechnicianCourse, onStartTraining]);

  return (
    <section
      className="collaborator-sector-view"
      aria-label="Gestione aggregata dei collaboratori"
      data-tutorial-region="collaborator-sectors"
    >
      {page !== "staff" && <InstructorSectorCard
        phoneCourses={page === "training" ? panelProps : undefined}
        state={stateOverride}
        actual={assignmentCounts.instructor}
        target={targets.instructor ?? 0}
        available={available}
        locked={automaticAssignment}
        now={now}
        onIncrement={() => onIncrement("instructor")}
        onDecrement={() => onDecrement("instructor")}
        onOpen={() => setOpenRole("instructor")}
        onToggleAutomaticTeaching={onToggleAutomaticTeaching ?? ignoreAutomaticTeachingToggle}
        onQuickTeacherTraining={onQuickTeacherTraining}
      />}

      {page !== "training" && <div className="collaborator-sector-grid">
        {(state.unlocks.gadget
          ? [...STANDARD_ROLES, "gadget" as const]
          : STANDARD_ROLES
        ).map((role) => (
          <StandardSectorCard
            key={role}
            state={stateOverride}
            role={role}
            actual={assignmentCounts[role]}
            target={targets[role] ?? 0}
            available={available}
            locked={automaticAssignment}
            now={now}
            onIncrement={() => onIncrement(role)}
            onDecrement={() => onDecrement(role)}
            onOpen={() => setOpenRole(role)}
          />
        ))}
        {!state.unlocks.gadget ? (
          <div className="collaborator-sector-placeholder" aria-hidden="true">
            <Icon name="settings" />
            <span>In arrivo</span>
          </div>
        ) : null}
      </div>}

      {openRole ? (
        <CollaboratorSectorPanel
          state={stateOverride}
          role={openRole}
          {...panelProps}
          onClose={() => setOpenRole(null)}
        />
      ) : null}
    </section>
  );
}
