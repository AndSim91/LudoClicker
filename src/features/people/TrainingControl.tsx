import { useMemo, useState } from "react";
import { ProgressBar } from "../../components/common/ProgressBar";
import {
  getFormDefinition,
  getFormTrainingCount,
  getInstructorFormCost,
  getInstructorQualificationCost,
  getStudentFormCost,
  getTechnicianCourseCost,
  getTrainingCourseTitle,
  hasOwnInstructorCourse,
  isAgonistCourse,
  type FormDefinition,
  type FormStudent,
} from "../../content/forms";
import {
  applyQualifyingCourseDiscount,
  getAnnualFormTrainingLimit,
  isAgonistCourseUnlocked,
  isCourseXUnlocked,
  isSISTechnicianCourseUnlocked,
} from "../../content/upgrades";
import {
  getFormTrainingYear,
  getGameMonthName,
  getGameYear,
  isSummerBreak,
} from "../../game/calendar";
import { GAME_CONFIG } from "../../game/config";
import { useGameStateSlices } from "../../game/GameStateContext";
import { useGameTime, useGameTimeSource } from "../../game/GameTimeContext";
import {
  selectAvailableInstructor,
  selectInstructorCapacity,
  selectInstructorTeachingCount,
} from "../../game/selectors";
import { getTrainingPhase } from "../../game/teacherTrainingFlow";
import type {
  Collaborator,
  FormId,
  FormTraining,
  FormTrainingStartMode,
  GameState,
} from "../../game/types";
import { formatCurrency } from "../../shared/formatters";
import {
  countQualifiedInstructors,
} from "./instructorGroupPresentation";
import { TrainingFormPreview } from "./PersonPresentation";
import { getDefaultTrainingOption } from "./peoplePresentation";
import { TrainingOptionPicker } from "./TrainingOptionPicker";
import { getTechnicianCourseDefinitions, getTrainingDefinitions } from "./trainingOptions";
import { getQualifyingCourseCost, isTutorialInstructorScholarship } from "../../game/tutorialScholarship";

type InstructorTeachingEntry = {
  id: string;
  displayName: string;
  training: NonNullable<FormStudent["training"]>;
};

// Built once per contacts/collaborators pair: every instructor row reads it.
const teachingStudentsCache = new WeakMap<
  GameState["contacts"],
  { collaborators: GameState["collaborators"]; byInstructor: Map<string, InstructorTeachingEntry[]> }
>();

function getInstructorTeachingStudents(
  contacts: GameState["contacts"],
  collaborators: GameState["collaborators"],
  instructorId: string,
): InstructorTeachingEntry[] {
  let cached = teachingStudentsCache.get(contacts);
  if (cached?.collaborators !== collaborators) {
    const byInstructor = new Map<string, InstructorTeachingEntry[]>();
    const add = (id: string, displayName: string, training: FormStudent["training"]) => {
      if (!training?.instructorId) return;
      const entries = byInstructor.get(training.instructorId);
      const entry = { id, displayName, training };
      if (entries) entries.push(entry);
      else byInstructor.set(training.instructorId, [entry]);
    };
    for (const contact of contacts) {
      add(contact.id, `${contact.firstName} ${contact.lastName}`, contact.training);
    }
    for (const collaborator of collaborators) {
      add(collaborator.id, collaborator.displayName, collaborator.training);
    }
    cached = { collaborators, byInstructor };
    teachingStudentsCache.set(contacts, cached);
  }
  return cached.byInstructor.get(instructorId) ?? [];
}

function useInstructorTeachingEntries(state: GameState, instructorId: string) {
  const courseXUnlocked = isCourseXUnlocked(state.upgrades);
  return useMemo(
    () => getInstructorTeachingStudents(
      state.contacts,
      state.collaborators,
      instructorId,
    ).filter((entry) => courseXUnlocked || entry.training.formId !== "course-x"),
    [state.contacts, state.collaborators, instructorId, courseXUnlocked],
  );
}

function getTrainingProgress(
  training: NonNullable<FormStudent["training"]>,
  now: number,
): number {
  if (training.status === "waitingForEquipment") return 0;
  const duration = training.completesAt - training.startedAt;
  return duration <= 0
    ? 100
    : Math.min(100, Math.max(0, ((now - training.startedAt) / duration) * 100));
}

function getDisplayedTrainingCost(
  state: GameState,
  personId: string,
  collaborator: Collaborator | undefined,
  definition: FormDefinition,
  qualification: boolean,
  mode: FormTrainingStartMode,
): number {
  if (qualification) {
    return getQualifyingCourseCost(
      state,
      getInstructorQualificationCost(definition.cost),
      definition.id,
    );
  }
  const availableInstructor = !isSummerBreak(state.school.currentMonth)
    ? selectAvailableInstructor(state, definition.id, personId)
    : undefined;
  if (availableInstructor) return getStudentFormCost(definition.cost);
  if (
    mode === "standard" &&
    collaborator?.assignment === "instructor" &&
    hasOwnInstructorCourse(definition.id)
  ) {
    return getQualifyingCourseCost(
      state,
      getInstructorFormCost(definition.cost),
      definition.id,
    );
  }
  return definition.cost;
}

function InstructorTeachingSummary({
  entries,
  now,
  agonistCourseUnlocked,
}: {
  entries: InstructorTeachingEntry[];
  now: number;
  agonistCourseUnlocked: boolean;
}) {
  return (
    <div className="instructor-teaching" aria-label="Allievi in formazione">
      {entries.map((entry) => {
        const definition = isAgonistCourse(entry.training.formId)
          ? undefined
          : getFormDefinition(entry.training.formId);
        const waitingForEquipment = entry.training.status === "waitingForEquipment";
        const progress = getTrainingProgress(entry.training, now);
        return (
          <div className="instructor-student" key={entry.id}>
            <span className="instructor-student-copy">
              <strong>{entry.displayName}</strong>
              <small>
                {getTrainingCourseTitle(
                  entry.training.formId,
                  agonistCourseUnlocked,
                  entry.training.agonistCourseGrantsStats,
                )}
                {definition?.branch ? ` · ${definition.branch}` : ""}
              </small>
            </span>
            <strong className="instructor-student-progress">
              {waitingForEquipment ? "In attesa di spade" : `${Math.round(progress)}%`}
            </strong>
            <ProgressBar
              className="instructor-student-progress-bar"
              label={`Formazione di ${entry.displayName}`}
              value={progress}
              durationMs={entry.training.completesAt - entry.training.startedAt}
            />
          </div>
        );
      })}
    </div>
  );
}

export function InstructorCompactActivity({
  collaborator,
  state: stateOverride,
  athleticPreparationActive = false,
}: {
  collaborator: Collaborator;
  state?: GameState;
  athleticPreparationActive?: boolean;
}) {
  const state = useGameStateSlices(
    ["collaborators", "contacts", "school", "unlocks", "upgrades"],
    stateOverride,
  );
  const teaching = useInstructorTeachingEntries(state, collaborator.id);
  const capacity = selectInstructorCapacity(state);
  const isPaused = useGameTimeSource()?.isPaused ?? false;
  const now = useGameTime(
    teaching.length > 0,
    GAME_CONFIG.progressUpdateIntervalMs,
  );

  if (teaching.length === 0) {
    if (athleticPreparationActive) {
      return (
        <div
          className="instructor-compact-activity-list"
          aria-label={`Attività di ${collaborator.displayName}`}
        >
          <span className="instructor-compact-activity is-athletic-preparation">
            <span className="collaborator-activity-title">
              <strong>Preparazione atletica</strong>
              <small>Attività continuativa</small>
            </span>
            <span className="collaborator-activity-progress">
              <strong>In corso</strong>
              <ProgressBar
                className="collaborator-progress-bar"
                label={`Preparazione atletica di ${collaborator.displayName}`}
                value={0}
                valueText={isPaused ? "Attività in pausa" : "Attività continuativa"}
                indeterminate
                paused={isPaused}
              />
            </span>
          </span>
        </div>
      );
    }
    return (
      <div className="instructor-compact-activity-list" aria-label="Allievi seguiti">
        <span className="instructor-compact-activity is-waiting">
          <span className="collaborator-activity-title">
            <strong>In attesa di un allievo</strong>
            <small>0/{capacity} posti</small>
          </span>
          <span className="collaborator-activity-progress is-empty">
            <strong>—</strong>
          </span>
        </span>
      </div>
    );
  }

  return (
    <div className="instructor-compact-activity-list" aria-label="Allievi seguiti">
      {teaching.map((entry) => {
        const waitingForEquipment = entry.training.status === "waitingForEquipment";
        const progress = getTrainingProgress(entry.training, now);
        return (
          <span className="instructor-compact-activity" key={entry.id}>
            <span className="collaborator-activity-title">
              <strong>{entry.displayName}</strong>
              <small>{getTrainingCourseTitle(
                entry.training.formId,
                isAgonistCourseUnlocked(state.upgrades),
                entry.training.agonistCourseGrantsStats,
              )}</small>
            </span>
            <span className="collaborator-activity-progress">
              <strong>{waitingForEquipment ? "In attesa di spade" : `${Math.round(progress)}%`}</strong>
              <ProgressBar
                className="collaborator-progress-bar"
                label={`Formazione di ${entry.displayName}`}
                value={progress}
                durationMs={entry.training.completesAt - entry.training.startedAt}
              />
            </span>
          </span>
        );
      })}
    </div>
  );
}

export function TechnicianCourseControl({
  collaborator,
  state: stateOverride,
  onBookTechnicianCourse,
  variant = "default",
  showUnavailableState = false,
  presentation = "collapsible",
}: {
  collaborator: Collaborator;
  state?: GameState;
  onBookTechnicianCourse?: (collaboratorId: string, formId: FormId) => void;
  variant?: "default" | "compact";
  showUnavailableState?: boolean;
  presentation?: "collapsible" | "inline";
}) {
  const state = useGameStateSlices(
    ["collaborators", "contacts", "school", "unlocks", "upgrades"],
    stateOverride,
  );
  const [selectedFormId, setSelectedFormId] = useState<FormId | "">("");
  const [isSISExpanded, setIsSISExpanded] = useState(false);
  const isInline = presentation === "inline";
  const isExpanded = isInline || isSISExpanded;
  const reservation = collaborator.technicianCourseReservation;
  const sisUnlocked = isSISTechnicianCourseUnlocked(state.upgrades);
  const courseXUnlocked = isCourseXUnlocked(state.upgrades);
  const technicianCounts = useMemo(
    () => countQualifiedInstructors(
      state.collaborators.filter((candidate) => candidate.assignment === "instructor"),
      "technician",
    ),
    [state.collaborators],
  );
  const definitions = getTechnicianCourseDefinitions(collaborator, courseXUnlocked);
  const variantClass = variant === "compact" ? " training-compact" : "";

  if (collaborator.technicianCourse) return null;
  if (reservation?.formId === "course-x" && !courseXUnlocked) {
    return null;
  }
  if (reservation && (courseXUnlocked || reservation.formId !== "course-x")) {
    const definition = getFormDefinition(reservation.formId);
    const startMonth = getGameMonthName(reservation.eligibleMonth);
    const startYear = getGameYear(reservation.eligibleMonth);
    const courseName = definition?.longName ?? reservation.formId;
    const reservationDescription =
      `Corso Tecnico SIS prenotato: ${courseName}. ` +
      `Partenza da ${startMonth}, anno ${startYear}, appena il collaboratore \u00e8 libero.`;
    return (
      <div
        className={`training-future technician-course-reservation${variantClass}`}
        role="status"
        aria-label={reservationDescription}
        title={reservationDescription}
      >
        <span className="technician-course-badge" aria-hidden="true">SIS</span>
        <span className="technician-course-reservation-copy">
          <strong>{courseName}</strong>
          <small>Prenotato &middot; {startMonth}, anno {startYear}</small>
        </span>
      </div>
    );
  }
  if (!sisUnlocked) return null;
  if (!onBookTechnicianCourse || definitions.length === 0) {
    return showUnavailableState ? (
      <div className={`training-locked${variantClass}`}>
        <span>Formazione Tecnici</span>
        <strong>Nessun percorso disponibile</strong>
      </div>
    ) : null;
  }
  const options = definitions.map((definition) => ({
    definition,
    costLabel: formatCurrency(applyQualifyingCourseDiscount(
      state.upgrades,
      getTechnicianCourseCost(definition.cost),
    )),
    contextLabel: "Corso Tecnico SIS",
    coverage: technicianCounts.has(definition.id) ? "covered" as const : "uncovered" as const,
    qualified: { count: technicianCounts.get(definition.id) ?? 0, role: "technician" as const },
  }));
  const selected = definitions.find((definition) => definition.id === selectedFormId) ??
    getDefaultTrainingOption(options)?.definition;
  const cost = selected
    ? applyQualifyingCourseDiscount(
        state.upgrades,
        getTechnicianCourseCost(selected.cost),
      )
    : 0;
  const lacksFunds = selected ? state.school.euros < cost : false;

  return (
    <div
      className={[
        "training-control technician-course-control",
        isExpanded ? " is-expanded" : "",
        isInline ? " is-inline" : "",
        variantClass,
      ].join("")}
    >
      {isInline ? null : (
        <button
          type="button"
          className="technician-course-heading"
          aria-expanded={isSISExpanded}
          onClick={() => setIsSISExpanded((expanded) => !expanded)}
        >
          <span className="technician-course-badge">SIS</span>
          <span className="technician-course-heading-copy">
            <strong>Corso Tecnici</strong>
          </span>
          <span className="technician-course-toggle" aria-hidden="true">
            {isSISExpanded ? "\u2212" : "+"}
          </span>
        </button>
      )}
      {isExpanded ? (
        <>
          <div className="training-form-choice">
            {definitions.length > 1 ? (
              <TrainingOptionPicker
                displayName={collaborator.displayName}
                label="Scegli il percorso da Tecnico"
                options={options}
                selectedFormId={selectedFormId}
                onSelect={setSelectedFormId}
              />
            ) : selected ? (
              <>
                <span className="training-form-label">Percorso Tecnico alla SIS</span>
                <TrainingFormPreview definition={selected} />
              </>
            ) : null}
          </div>
          <button
            type="button"
            className="training-start-button"
            disabled={!selected || lacksFunds}
            onClick={() => selected && onBookTechnicianCourse(collaborator.id, selected.id)}
          >
            {!selected
              ? "Seleziona una Forma"
              : lacksFunds
                ? `Servono ${formatCurrency(cost)}`
                : `Prenota SIS · ${formatCurrency(cost)}`}
          </button>
        </>
      ) : null}
    </div>
  );
}

export function InstructorQualificationTraining({
  collaborator,
  state,
  onStartTraining,
  collaboratorsById,
}: {
  collaborator: Collaborator;
  state?: GameState;
  onStartTraining: (personId: string, formId: FormId) => void;
  collaboratorsById: Map<string, Collaborator>;
}) {
  return (
    <TrainingControl
      personId={collaborator.id}
      displayName={collaborator.displayName}
      student={collaborator}
      state={state}
      collaboratorsById={collaboratorsById}
      onStartTraining={onStartTraining}
      variant="compact"
      course={collaborator.instructorCourse}
    />
  );
}

export function InstructorTechnicianTraining({
  collaborator,
  state,
  onStartTraining,
  onBookTechnicianCourse,
  collaboratorsById,
}: {
  collaborator: Collaborator;
  state?: GameState;
  onStartTraining: (personId: string, formId: FormId) => void;
  onBookTechnicianCourse?: (collaboratorId: string, formId: FormId) => void;
  collaboratorsById: Map<string, Collaborator>;
}) {
  if (collaborator.technicianCourse) {
    return (
      <TrainingControl
        personId={collaborator.id}
        displayName={collaborator.displayName}
        student={collaborator}
        state={state}
        collaboratorsById={collaboratorsById}
        onStartTraining={onStartTraining}
        variant="compact"
        course={collaborator.technicianCourse}
      />
    );
  }
  return (
    <TechnicianCourseControl
      collaborator={collaborator}
      state={state}
      onBookTechnicianCourse={onBookTechnicianCourse}
      variant="compact"
      showUnavailableState
      presentation="inline"
    />
  );
}

export function InstructorCompactTraining({
  collaborator,
  state: stateOverride,
  onStartTraining,
  onBookTechnicianCourse,
  collaboratorsById,
  showTechnicianCourse = true,
}: {
  collaborator: Collaborator;
  state?: GameState;
  onStartTraining: (personId: string, formId: FormId) => void;
  onBookTechnicianCourse?: (collaboratorId: string, formId: FormId) => void;
  collaboratorsById: Map<string, Collaborator>;
  showTechnicianCourse?: boolean;
}) {
  return (
    <div className="instructor-compact-training" aria-label="Formazione istruttore">
      <TrainingControl
        personId={collaborator.id}
        displayName={collaborator.displayName}
        student={collaborator}
        state={stateOverride}
        collaboratorsById={collaboratorsById}
        onStartTraining={onStartTraining}
        variant="compact"
      />
      {showTechnicianCourse && collaborator.technicianCourse ? (
        <TrainingControl
          personId={collaborator.id}
          displayName={collaborator.displayName}
          student={collaborator}
          state={stateOverride}
          collaboratorsById={collaboratorsById}
          onStartTraining={onStartTraining}
          variant="compact"
          course={collaborator.technicianCourse}
        />
      ) : showTechnicianCourse ? (
        <TechnicianCourseControl
          collaborator={collaborator}
          state={stateOverride}
          onBookTechnicianCourse={onBookTechnicianCourse}
          variant="compact"
        />
      ) : null}
    </div>
  );
}

export function InstructorPanel({
  collaborator,
  state: stateOverride,
  onStartTraining,
  onBookTechnicianCourse,
  collaboratorsById,
}: {
  collaborator: Collaborator;
  state?: GameState;
  onStartTraining: (personId: string, formId: FormId) => void;
  onBookTechnicianCourse?: (collaboratorId: string, formId: FormId) => void;
  collaboratorsById: Map<string, Collaborator>;
}) {
  const state = useGameStateSlices(
    ["collaborators", "contacts", "school", "unlocks", "upgrades"],
    stateOverride,
  );
  const teachingCount = selectInstructorTeachingCount(state, collaborator.id);
  const capacity = selectInstructorCapacity(state);
  const teaching = useInstructorTeachingEntries(state, collaborator.id);
  const now = useGameTime(
    teaching.length > 0,
    GAME_CONFIG.progressUpdateIntervalMs,
  );
  return (
    <div className="instructor-panel">
      <div className="instructor-panel-heading">
        <span><strong>Lezioni automatiche</strong><small>{teachingCount}/{capacity} allievi</small></span>
      </div>
      {teaching.length > 0
        ? <InstructorTeachingSummary
            entries={teaching}
            now={now}
            agonistCourseUnlocked={isAgonistCourseUnlocked(state.upgrades)}
          />
        : <small>In attesa del prossimo allievo compatibile.</small>}
      <TrainingControl
        personId={collaborator.id}
        displayName={collaborator.displayName}
        student={collaborator}
        state={stateOverride}
        collaboratorsById={collaboratorsById}
        onStartTraining={onStartTraining}
      />
      <TechnicianCourseControl
        collaborator={collaborator}
        state={stateOverride}
        onBookTechnicianCourse={onBookTechnicianCourse}
      />
    </div>
  );
}

export function TrainingControl({
  personId,
  displayName,
  student,
  state: stateOverride,
  onStartTraining,
  collaboratorsById,
  variant = "default",
  trainingMode = "standard",
  course,
}: {
  personId: string;
  displayName: string;
  student: FormStudent;
  state?: GameState;
  collaboratorsById: Map<string, Collaborator>;
  onStartTraining: (
    personId: string,
    formId: FormId,
    mode?: FormTrainingStartMode,
  ) => void;
  variant?: "default" | "compact" | "roster";
  trainingMode?: FormTrainingStartMode;
  /** The course to show; by default the course as allievo, then the Corso Istruttori. */
  course?: FormTraining;
}) {
  // Corsi in parallelo (13/10/2026): one course shown at a time until the concept.
  const shownTraining = course ?? student.training ??
    ("instructorCourse" in student ? (student as Collaborator).instructorCourse : undefined);
  const state = useGameStateSlices(
    ["collaborators", "contacts", "school", "unlocks", "upgrades"],
    stateOverride,
  );
  const [selectedFormId, setSelectedFormId] = useState<FormId | "">("");
  const now = useGameTime(
    Boolean(shownTraining),
    GAME_CONFIG.progressUpdateIntervalMs,
  );
  const trainingYear = getFormTrainingYear(state.school.currentMonth);
  const annualTrainingLimit = getAnnualFormTrainingLimit(state.upgrades);
  const courseXUnlocked = isCourseXUnlocked(state.upgrades);
  const instructorCounts = useMemo(
    () => countQualifiedInstructors(
      state.collaborators.filter((candidate) => candidate.assignment === "instructor"),
      "instructor",
    ),
    [state.collaborators],
  );
  const annualTrainingAvailable =
    getFormTrainingCount(student, trainingYear) < annualTrainingLimit;
  const collaborator = collaboratorsById.get(personId);
  const hasAssignedInstructor = state.collaborators.some(
    (candidate) => candidate.assignment === "instructor",
  );
  const variantClass = variant === "compact"
    ? " training-compact"
    : variant === "roster"
      ? " training-roster"
      : "";

  // Before the Forme open (10 members) nothing is shown: no lock, no spoiler (08/10/2026).
  if (!state.unlocks.forms) return null;
  if (shownTraining?.formId === "course-x" && !courseXUnlocked) {
    const progress = getTrainingProgress(shownTraining, now);
    const waitingForEquipment = shownTraining.status === "waitingForEquipment";
    return (
      <div className={`training-progress${variantClass}`}>
        <span>Formazione precedente in corso</span>
        <strong>{waitingForEquipment ? "In attesa di spade" : `${Math.round(progress)}%`}</strong>
        <ProgressBar
          className="training-progress-bar"
          label={`Formazione di ${displayName}`}
          value={progress}
          durationMs={shownTraining.completesAt - shownTraining.startedAt}
        />
      </div>
    );
  }
  if (shownTraining) {
    const definition = isAgonistCourse(shownTraining.formId)
      ? undefined
      : getFormDefinition(shownTraining.formId);
    const instructor = shownTraining.instructorId
      ? collaboratorsById.get(shownTraining.instructorId)
      : undefined;
    const technician = shownTraining.technicianId
      ? collaboratorsById.get(shownTraining.technicianId)
      : undefined;
    const trainingPhase = getTrainingPhase(shownTraining);
    const courseTitle = shownTraining.refresher
      ? `Corso di aggiornamento · ${definition?.longName ?? "Forma"}`
      : trainingPhase === "instructor"
      ? `Corso Istruttori · ${definition?.longName ?? "Forma"}`
      : trainingPhase === "technician"
        ? `Corso Tecnico SIS · ${definition?.longName ?? "Forma"}`
        : getTrainingCourseTitle(
            shownTraining.formId,
            isAgonistCourseUnlocked(state.upgrades),
            shownTraining.agonistCourseGrantsStats,
          );
    const progress = getTrainingProgress(shownTraining, now);
    const waitingForEquipment = shownTraining.status === "waitingForEquipment";
    return (
      <div className={`training-progress${variantClass}`}>
        <span>
          {courseTitle}
          {definition?.branch ? ` — ${definition.branch}` : ""}
          {instructor ? ` · con ${instructor.displayName}` : ""}
          {technician ? ` · con il Tecnico ${technician.displayName}` : ""}
          {shownTraining.trainingTrack === "combined-instructor" && trainingPhase === "athlete"
            ? " · attestato incluso"
            : ""}
        </span>
        <strong>{waitingForEquipment ? "In attesa di spade" : `${Math.round(progress)}%`}</strong>
        <ProgressBar
          className="training-progress-bar"
          label={`Formazione di ${displayName}`}
          value={progress}
          durationMs={shownTraining.completesAt - shownTraining.startedAt}
        />
      </div>
    );
  }
  const summerBreak = isSummerBreak(state.school.currentMonth);
  const summerInstructorTraining = summerBreak &&
    trainingMode === "standard" &&
    collaborator?.assignment === "instructor";
  if (summerBreak && !summerInstructorTraining) {
    return <div className={`training-locked${variantClass}`}><span>Pausa estiva</span><strong>Le Forme riprendono a settembre</strong></div>;
  }

  const {
    qualification: qualificationDefinitions,
    available: academicallyAvailable,
  } = getTrainingDefinitions(state, student, collaborator, trainingMode);
  const available = academicallyAvailable;

  if (academicallyAvailable.length === 0) {
    if (!annualTrainingAvailable) {
      // C2 (Andrea, 13/10): quanti corsi dell'anno sono stati usati e quando si riparte.
      return (
        <div className={`training-locked${variantClass}`}>
          <strong>Corsi dell'anno {annualTrainingLimit}/{annualTrainingLimit}</strong>
          <span>riparte a settembre</span>
        </div>
      );
    }
    const latestForm = getFormDefinition(student.forms.at(-1)!);
    return <div className={`training-locked${variantClass}`}><strong title={`Fino alla ${latestForm?.longName ?? "ultima Forma"}`}>Percorso completato</strong></div>;
  }

  if (hasAssignedInstructor && (variant === "roster" || !collaborator)) {
    return (
      <div className={`training-future${variantClass}`}>
        <span>
          {available.length > 1 ? "Prossime Forme possibili" : "Prossima Forma"}
        </span>
        <div className="training-future-options">
          {available.map((definition) => (
            <TrainingFormPreview key={definition.id} definition={definition} />
          ))}
        </div>
      </div>
    );
  }

  const needsSelection = qualificationDefinitions.length > 0 ||
    (student.forms.includes("course-y") && available.length > 1);
  const trainingOptions = available.map((definition) => {
    const qualification = qualificationDefinitions.some(
      (candidate) => candidate.id === definition.id,
    );
    const cost = getDisplayedTrainingCost(
      state,
      personId,
      collaborator,
      definition,
      qualification,
      trainingMode,
    );
    const scholarship = cost === 0 && collaborator?.assignment === "instructor" &&
      isTutorialInstructorScholarship(state);
    const hasInstructorDiscount = !qualification && cost < definition.cost;
    return {
      definition,
      qualification,
      scholarship,
      costLabel: formatCurrency(cost),
      coverage: qualification
        ? instructorCounts.has(definition.id) ? "covered" as const : "uncovered" as const
        : undefined,
      // Solo per chi diventerà Istruttore: aiuta a scegliere le Forme che mancano alla scuola.
      qualified: collaborator?.assignment === "instructor"
        ? { count: instructorCounts.get(definition.id) ?? 0, role: "instructor" as const }
        : undefined,
      contextLabel: scholarship
        ? "Borsa di studio"
        : qualification
        ? "Corso Istruttori"
        : hasInstructorDiscount
          ? "Sconto Istruttore"
          : cost > definition.cost
            ? "Qualifica inclusa"
            : undefined,
    };
  });
  const selectedOption = needsSelection
    ? trainingOptions.find((option) => option.definition.id === selectedFormId) ??
      getDefaultTrainingOption(trainingOptions)
    : trainingOptions[0];
  const selected = selectedOption?.definition;
  const selectedIsQualification = Boolean(selectedOption?.qualification);
  const selectedCost = selected
    ? getDisplayedTrainingCost(
        state,
        personId,
        collaborator,
        selected,
        selectedIsQualification,
        trainingMode,
      )
    : 0;
  const actionLabel = !selected
    ? "Seleziona una Forma"
    : state.school.euros < selectedCost
      ? `Servono ${formatCurrency(selectedCost)}`
      : selectedOption?.scholarship
        ? selectedIsQualification ? "Abilita · Gratis" : "Impara e abilita · Gratis"
      : selectedIsQualification
        ? `Abilita · ${formatCurrency(selectedCost)}`
        : selectedOption?.contextLabel === "Qualifica inclusa"
          ? `Impara e abilita · ${formatCurrency(selectedCost)}`
          : selectedCost === 0
            ? "Avvia gratuitamente"
            : `Paga e avvia · ${formatCurrency(selectedCost)}`;

  return (
    <div className={`training-control${variantClass}${needsSelection ? " has-options" : ""}`}>
      <div className="training-form-choice">
        {needsSelection ? (
          <TrainingOptionPicker
            displayName={displayName}
            label={qualificationDefinitions.length > 0
              ? "Scegli la prossima formazione"
              : "Scegli la specializzazione d'arma"}
            options={trainingOptions}
            selectedFormId={selectedFormId}
            onSelect={setSelectedFormId}
          />
        ) : (
          <span className="training-form-label">Prossima formazione · anno formativo {trainingYear}</span>
        )}
        {selected && !needsSelection ? <TrainingFormPreview definition={selected} /> : null}
      </div>
      <button
        type="button"
        className="training-start-button"
        data-tutorial-region={selectedOption?.scholarship ? "instructor-course" : undefined}
        disabled={!selected || state.school.euros < selectedCost}
        onClick={() => {
          if (!selected) return;
          if (trainingMode === "student-only") {
            onStartTraining(personId, selected.id, trainingMode);
            return;
          }
          onStartTraining(personId, selected.id);
        }}
      >
        {actionLabel}
      </button>
    </div>
  );
}
