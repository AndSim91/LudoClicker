import { ArrowLeftRight, BriefcaseBusiness, X } from "lucide-react";
import { useEffect } from "react";
import { ProgressBar } from "../../components/common/ProgressBar";
import { EquipmentConditionBar } from "../../components/equipment/EquipmentConditionBar";
import {
  COLLABORATOR_ASSIGNMENT_LABELS,
  getCollaboratorAssignmentLabel,
} from "../../content/collaboratorRoles";
import { getCollaboratorBonusSummary, getVisibleForms } from "../../content/forms";
import { getCollaboratorMasteryRoleLabel } from "../../content/mastery";
import { PERSON_RARITIES } from "../../content/rarities";
import { isCourseXUnlocked } from "../../content/upgrades";
import { getWorkProductivity } from "../../game/sectorMastery";
import { useGameStateSlices } from "../../game/GameStateContext";
import type {
  Collaborator,
  CollaboratorAssignment,
  Contact,
  FormId,
  GameState,
} from "../../game/types";
import { getRarityClassName } from "../../shared/rarityPresentation";
import { usePhoneBack } from "../../shared/usePhoneBack";
import { useOutlookTheme } from "../../shared/useOutlookTheme";
import { CollaboratorMasterySummary } from "./CollaboratorMasterySummary";
import { CollaboratorAvatar } from "./CollaboratorAvatar";
import { CollaboratorProfile } from "./CollaboratorProfile";
import { CollaboratorWork } from "./CollaboratorWork";
import type { CollaboratorAutomationPresentation } from "./collaboratorAutomationPresentation";
import { StaffForms } from "./FormPathMap";
import { PersonName } from "./PersonPresentation";
import { InstructorPanel, TrainingControl } from "./TrainingControl";
import { isCollaboratorAssignmentAvailable } from "../../game/unlocks";

export function CollaboratorDetailDrawer({
  state: stateOverride,
  collaborator,
  contact,
  automation,
  collaboratorsById,
  onAssign,
  onStartTraining,
  onBookTechnicianCourse,
  allowAssignment = true,
  onClose,
}: {
  state?: GameState;
  collaborator: Collaborator;
  contact?: Contact;
  automation: CollaboratorAutomationPresentation;
  collaboratorsById: Map<string, Collaborator>;
  onAssign: (collaboratorId: string, assignment: CollaboratorAssignment) => void;
  onStartTraining: (personId: string, formId: FormId) => void;
  onBookTechnicianCourse?: (collaboratorId: string, formId: FormId) => void;
  allowAssignment?: boolean;
  onClose: () => void;
}) {
  usePhoneBack(true, onClose);
  const outlook = useOutlookTheme();
  const state = useGameStateSlices(["appearancePurchases", "collaborators", "equipment", "network", "unlocks", "upgrades"], stateOverride);
  const courseXUnlocked = isCourseXUnlocked(state.upgrades);
  const certificates = getVisibleForms(collaborator.instructorForms, courseXUnlocked).length;
  const qualifications = getVisibleForms(collaborator.technicianForms ?? [], courseXUnlocked).length;
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  const forms = (
    <StaffForms
      forms={collaborator.forms}
      instructorForms={collaborator.instructorForms}
      technicianForms={collaborator.technicianForms}
      eLearningForms={collaborator.eLearningInstructorForms}
    />
  );
  const training = collaborator.assignment === "instructor" ? (
    <InstructorPanel
      collaborator={collaborator}
      state={stateOverride}
      onStartTraining={onStartTraining}
      onBookTechnicianCourse={onBookTechnicianCourse}
      collaboratorsById={collaboratorsById}
    />
  ) : (
    <TrainingControl
      personId={collaborator.id}
      displayName={collaborator.displayName}
      student={collaborator}
      state={stateOverride}
      collaboratorsById={collaboratorsById}
      onStartTraining={onStartTraining}
    />
  );
  const credentials = (
    <section className="collaborator-detail-section collaborator-detail-certificates">
      <h3>Attestati da istruttore</h3>
      <span>
        {certificates} {certificates === 1 ? "attestato" : "attestati"} ·{" "}
        {qualifications} {qualifications === 1 ? "qualifica" : "qualifiche"} da Tecnico
      </span>
    </section>
  );
  const assignment = allowAssignment && (
    <label className="collaborator-detail-assignment">
      <span>{outlook ? "Assegnazione" : collaborator.assignment
          ? <><ArrowLeftRight aria-hidden="true" /> Cambia incarico</>
          : <><BriefcaseBusiness aria-hidden="true" /> Assegna incarico</>}</span>
      <select
        aria-label={`Assegnazione di ${collaborator.displayName}`}
        data-tutorial-region={state.unlocks.social
          ? "collaborator-social-assignment"
          : undefined}
        data-tutorial-target={state.unlocks.social ? "true" : undefined}
        value={collaborator.assignment ?? ""}
        onChange={(event) => onAssign(
          collaborator.id,
          (event.target.value || null) as CollaboratorAssignment,
        )}
      >
        <option value="">Non assegnato</option>
        {Object.keys(COLLABORATOR_ASSIGNMENT_LABELS)
          .filter((value) => isCollaboratorAssignmentAvailable(value as CollaboratorAssignment, state.unlocks))
          .map((value) => (
          <option value={value} key={value}>
            {getCollaboratorAssignmentLabel(
              value as Exclude<CollaboratorAssignment, null>,
              state.unlocks.social,
            )}
          </option>
        ))}
      </select>
    </label>
  );
  const heading = (
    <header className="collaborator-detail-heading">
      <h2 id="collaborator-detail-title">Scheda collaboratore</h2>
      <button
        type="button"
        className="collaborator-detail-close"
        aria-label="Chiudi scheda collaboratore"
        onClick={onClose}
        autoFocus
      >
        <X aria-hidden="true" />
      </button>
    </header>
  );
  if (!outlook) {
    return (
      <aside className="collaborator-detail-drawer staff-profile" role="dialog" aria-labelledby="collaborator-detail-title">
        {heading}
        <CollaboratorProfile
          collaborator={collaborator}
          contact={contact}
          state={state}
          work={<CollaboratorWork collaborator={collaborator} automation={automation} state={stateOverride} />}
          forms={forms}
          training={<>{training}{credentials}</>}
        />
        {assignment}
      </aside>
    );
  }

  const bonusSummary = getCollaboratorBonusSummary(
    collaborator,
    collaborator.assignment
      ? getCollaboratorMasteryRoleLabel(collaborator.assignment, state.unlocks.social)
      : "",
    getWorkProductivity(state, collaborator),
  );
  const badgeLabel = PERSON_RARITIES[collaborator.rarity].collaboratorBadgeLabel;

  return (
    <aside className="collaborator-detail-drawer" role="dialog" aria-labelledby="collaborator-detail-title">
      {heading}
      <div className="collaborator-detail-scroll">
        <section className="collaborator-detail-identity">
          <CollaboratorAvatar collaborator={collaborator} contact={contact} owned={state.appearancePurchases} />
          <div>
            <PersonName
              displayName={collaborator.displayName}
              rarity={collaborator.rarity}
              secretLegendary={Boolean(contact?.secretLegendaryId)}
            />
            {badgeLabel ? <span>{badgeLabel}</span> : null}
            {contact ? (
              <span className={`rarity-address ${getRarityClassName(collaborator.rarity, Boolean(contact.secretLegendaryId))}`}>{contact.email}</span>
            ) : null}
          </div>
        </section>

        <section className="collaborator-detail-profile">
          <div>
            <h3>Forme conosciute</h3>
            {forms}
          </div>
          <div>
            <h3>Bonus attivo</h3>
            <strong className="form-bonus-summary">{bonusSummary}</strong>
          </div>
        </section>

        <section className="collaborator-detail-current" aria-label="Attività corrente">
          <div>
            <span>Assegnazione attuale</span>
            <strong>
              {collaborator.assignment
                ? getCollaboratorAssignmentLabel(
                    collaborator.assignment,
                    state.unlocks.social,
                  )
                : "Non assegnato"}
            </strong>
          </div>
          <div>
            <span>Lavoro attuale</span>
            <strong>{automation.title}</strong>
            {automation.detail ? <small>{automation.detail}</small> : null}
          </div>
          <div className="collaborator-detail-progress">
            <span>{collaborator.assignment === "equipment" ? "Condizione" : "Progresso"}</span>
            {collaborator.assignment === "equipment" ? (
              <EquipmentConditionBar
                equipment={state.equipment}
                compact
                ariaLabel={`Condizione attrezzatura nel dettaglio di ${collaborator.displayName}`}
              />
            ) : automation.progress === undefined ? (
              <strong>—</strong>
            ) : (
              <>
                <strong>{Math.round(automation.progress)}%</strong>
                <ProgressBar
                  className="collaborator-progress-bar"
                  label={automation.progressLabel ?? automation.title}
                  value={automation.progress}
                  durationMs={automation.durationMs}
                />
              </>
            )}
          </div>
        </section>
        <section className="collaborator-detail-section">
          <h3>Maestrie</h3>
          <CollaboratorMasterySummary state={state} collaborator={collaborator} defaultOpen />
        </section>
        <section className="collaborator-detail-section">
          <h3>Formazione</h3>
          {training}
        </section>
        {credentials}
        {assignment}
      </div>
    </aside>
  );
}
