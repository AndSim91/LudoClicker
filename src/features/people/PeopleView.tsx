import { ChartNoAxesColumn, ChevronRight } from "lucide-react";
import { useOutlookTheme } from "../../shared/useOutlookTheme";
import type { ApplyAppearance } from "../../game/athleteAppearance";
import { useEffect, useMemo, useRef } from "react";
import { Icon } from "../../components/common/Icon";
import { PhoneGym } from "./PhoneGym";
import { getGroupedMemberCount } from "../../game/memberGroups";
import { GAME_CONFIG } from "../../game/config";
import { useGameStateSlices } from "../../game/GameStateContext";
import type {
  CollaboratorAssignment,
  CollaboratorMasteryRole,
  FormId,
  FormTrainingStartMode,
  GameState,
} from "../../game/types";
import { isCollaboratorAreaVisible } from "../../game/unlocks";
import { AutomaticAssignmentControl } from "./AutomaticAssignmentControl";
import { AutomaticTeaching } from "./AutomaticTeaching";
import { CollaboratorList } from "./CollaboratorList";
import { CollaboratorSectorView } from "./CollaboratorSectorView";
import { PhoneMission } from "./PhoneMission";
import { SchoolTabs, type SchoolPage } from "./SchoolTabs";
import { SchoolPanel } from "./SchoolPanel";
import { GymScene, LessonGym } from "./GymScene";
import { MemberCompositionBar } from "./MemberCompositionBar";
import { MemberList } from "./MemberList";

const ignoreFavoriteToggle = () => undefined;
const ignoreCollaboratorAssignmentChange = () => undefined;
const ignoreAutomaticTeachingToggle = () => undefined;

function CouncilProgress({ count }: { count: number }) {
  const target = GAME_CONFIG.collaboratorAggregateUnlockCount;
  return (
    <div className="council-progress" role="progressbar" aria-label="Verso il Consiglio delle Onde"
      aria-valuenow={count} aria-valuemin={0} aria-valuemax={target}>
      <div>Consiglio<small> delle Onde</small> <b>{count} / {target}</b></div>
      <div className="council-segments">
        {Array.from({ length: target }, (_, i) => <i key={i} className={i < count ? "is-filled" : undefined} />)}
      </div>
    </div>
  );
}

export function PeopleView({
  page,
  focusGadgetStaff,
  onPageChange,
  onOpenDay,
  onPetVedetta,
  onCompose,
  onOpenEvents,
  state: stateOverride,
  onAssign,
  onStartTraining,
  onToggleAutomaticTeaching,
  onQuickTeacherTraining,
  onToggleFavorite,
  onApplyAppearance,
  onCancelEnrollment,
  onBookTechnicianCourse,
  onIncrementCollaboratorAssignment,
  onDecrementCollaboratorAssignment,
  onToggleAutomaticAssignment,
  onChangeAutomaticShare,
  onOpenAnnualReport,
}: {
  page?: SchoolPage;
  focusGadgetStaff?: boolean;
  onOpenDay?: () => void;
  onPetVedetta?: () => void;
  onCompose?: () => void;
  onOpenEvents?: (view: "events") => void;
  onPageChange?: (page: SchoolPage) => void;
  state?: GameState;
  onAssign: (collaboratorId: string, assignment: CollaboratorAssignment) => void;
  onStartTraining: (
    personId: string,
    formId: FormId,
    mode?: FormTrainingStartMode,
  ) => void;
  onToggleAutomaticTeaching?: (enabled: boolean) => void;
  onQuickTeacherTraining?: (kind: "instructor" | "technician", max?: boolean) => void;
  onApplyAppearance?: ApplyAppearance;
  onToggleFavorite?: (contactId: string) => void;
  onCancelEnrollment?: (contactId: string) => void;
  onBookTechnicianCourse?: (collaboratorId: string, formId: FormId) => void;
  onIncrementCollaboratorAssignment?: (assignment: CollaboratorMasteryRole) => void;
  onDecrementCollaboratorAssignment?: (assignment: CollaboratorMasteryRole) => void;
  onToggleAutomaticAssignment?: (enabled: boolean) => void;
  onChangeAutomaticShare?: (assignment: CollaboratorMasteryRole, level: number) => void;
  /** Consiglio delle Onde: «Report annuale», the year so far and last year's pagella. */
  onOpenAnnualReport?: () => void;
}) {
  const state = useGameStateSlices(
    [
      "collaboratorManagement",
      "collaborators",
      "contacts",
      "memberGroups",
      "unlocks",
    ],
    stateOverride,
  );
  const members = useMemo(
    () =>
      state.contacts.filter((contact) => contact.status === "enrolled"),
    [state.contacts],
  );
  const collaboratorsById = useMemo(
    () => new Map(state.collaborators.map((collaborator) => [collaborator.id, collaborator])),
    [state.collaborators],
  );
  const staff = useRef<HTMLElement>(null);
  const automatic = Boolean(state.collaboratorManagement.automaticShares);
  useEffect(() => {
    if (!focusGadgetStaff || !staff.current) return;
    const target = automatic ? null : staff.current.querySelector('[data-sector="gadget"]');
    (target ?? staff.current).scrollIntoView?.({ block: target ? "center" : "start" });
  }, [focusGadgetStaff, automatic]);
  const showCollaborators = isCollaboratorAreaVisible(state);
  const showAggregateCollaborators = state.collaboratorManagement.aggregateViewUnlocked;
  const current = page === "training" && !showAggregateCollaborators ? "gym" : page;
  const outlook = useOutlookTheme();
  const animatedGym = current === "gym" && !outlook;
  const showAssignmentPanel = current !== "training" && (showAggregateCollaborators || automatic)
    && !!onToggleAutomaticAssignment && !!onChangeAutomaticShare;
  const enrolled = members.length + getGroupedMemberCount(state);
  const total = enrolled.toLocaleString("it-IT");
  const availableCollaborators = state.collaborators.filter(
    (collaborator) => collaborator.assignment === null,
  ).length;

  return (
    <main key={current ?? "full"} className="overview-view people-view" data-school-page={current}>
      {current && onPageChange ? (
        !animatedGym && <SchoolTabs page={current} training={showAggregateCollaborators} onChange={onPageChange} />
      ) : <header className="people-hero">
        <span className="people-page-mark" aria-hidden="true">
          <Icon name="people" />
        </span>
        <div className="people-page-heading">
          <div className="people-page-title-row">
            <h1>Scuola</h1>
          </div>
          <p>Dove si insegnano Servizio, Cura e Rispetto agli allievi</p>
        </div>
        <svg
          className="people-hero-waves"
          viewBox="0 0 520 96"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path d="M0 78 C108 38 207 93 315 49 C387 20 451 13 520 9" />
          <path d="M0 87 C111 47 209 101 321 57 C394 28 457 21 520 17" />
          <path d="M0 96 C117 57 216 108 328 65 C400 37 462 30 520 25" />
          <path d="M42 96 C151 70 232 111 342 72 C410 48 468 41 520 35" />
        </svg>
      </header>}
      {current === "gym" && onPageChange && (
        <PhoneGym state={stateOverride} enrolled={enrolled} onPetVedetta={onPetVedetta}
          instructors={state.collaborators.filter(person => person.assignment === "instructor").length}
          onTraining={showAggregateCollaborators ? () => onPageChange("training") : undefined}
          onMembers={() => onPageChange("members")} onReport={showAggregateCollaborators ? onOpenAnnualReport : undefined} />
      )}
      {!current && <GymScene state={stateOverride} onPetVedetta={onPetVedetta} />}
      {current === "training" && showCollaborators && <LessonGym state={stateOverride} />}
      {showCollaborators && (!current || current === "gym" || current === "training") ? (
        <section
          className="people-section"
          ref={staff}
          data-assignment-panel={showAssignmentPanel || undefined}
          data-tutorial-region="collaborator-section"
          data-tutorial-target="true"
        >
          {current !== "training" && <>
          <div className="people-section-heading is-inline-count">
            <h2>Collaboratori</h2>
            <span>{showAggregateCollaborators
              ? `${availableCollaborators}/${state.collaborators.length} liberi`
              : state.collaborators.length}</span>
            {!showAggregateCollaborators && state.collaborators.length < GAME_CONFIG.collaboratorAggregateUnlockCount &&
              <CouncilProgress count={state.collaborators.length} />}
            {!current && showAggregateCollaborators && onOpenAnnualReport ? (
              <button type="button" className="annual-report-button" onClick={onOpenAnnualReport}>
                <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 13.5V7.5M6.5 13.5V4M10 13.5V9M13.5 13.5V2.5M1.5 13.5h13" /></svg>
                Report annuale
              </button>
            ) : null}
          </div>
          {showAssignmentPanel ? (
            <AutomaticAssignmentControl
              compact={current === "gym"}
              state={stateOverride}
              onToggle={onToggleAutomaticAssignment}
              onChangeShare={onChangeAutomaticShare}
            />
          ) : null}
          </>}
          {!showAggregateCollaborators && state.unlocks.forms && state.collaborators.length > 0 && (
            <AutomaticTeaching state={stateOverride} onChange={onToggleAutomaticTeaching ?? ignoreAutomaticTeachingToggle} />
          )}
          {showAggregateCollaborators ? (
            <CollaboratorSectorView
              page={current === "gym" ? "staff" : current}
              onOpenCourses={onPageChange && (() => onPageChange("training"))}
              state={stateOverride}
              collaboratorsById={collaboratorsById}
              onIncrement={onIncrementCollaboratorAssignment ?? ignoreCollaboratorAssignmentChange}
              onDecrement={onDecrementCollaboratorAssignment ?? ignoreCollaboratorAssignmentChange}
              onStartTraining={onStartTraining}
              onBookTechnicianCourse={onBookTechnicianCourse}
              onToggleAutomaticTeaching={onToggleAutomaticTeaching ?? ignoreAutomaticTeachingToggle}
              onQuickTeacherTraining={onQuickTeacherTraining}
            />
          ) : (
            <CollaboratorList
              state={stateOverride}
              onAssign={onAssign}
              onStartTraining={onStartTraining}
              onBookTechnicianCourse={onBookTechnicianCourse}
              collaboratorsById={collaboratorsById}
            />
          )}
        </section>
      ) : null}

      {animatedGym && showAggregateCollaborators && onOpenAnnualReport && (
        <button type="button" className="phone-gym-report" onClick={onOpenAnnualReport}>
          <ChartNoAxesColumn aria-hidden="true" /> Report annuale <ChevronRight aria-hidden="true" />
        </button>
      )}
      {current === "gym" && onOpenDay && onCompose && onOpenEvents && (
        <PhoneMission state={stateOverride} onOpenDay={onOpenDay} onCompose={onCompose} onOpenEvents={onOpenEvents} />
      )}
      {(!current || current === "members") && <SchoolPanel as="section" className="people-section"
        defer={!current && showAggregateCollaborators}>
        <div className="people-section-heading is-inline-count">
          <h2>Iscritti attivi</h2>
          <span>{total}</span>
        </div>
        <MemberCompositionBar members={members} groups={state.memberGroups ?? []} />
        <MemberList
          state={stateOverride}
          members={members}
          collaboratorsById={collaboratorsById}
          onStartTraining={onStartTraining}
          onApplyAppearance={onApplyAppearance}
          onToggleFavorite={onToggleFavorite ?? ignoreFavoriteToggle}
          onCancelEnrollment={onCancelEnrollment ?? ignoreFavoriteToggle}
        />
      </SchoolPanel>}
    </main>
  );
}
