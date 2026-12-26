import { MapPin, UserRoundCheck } from "lucide-react";
import { ProgressBar } from "../../components/common/ProgressBar";
import { EquipmentConditionBar } from "../../components/equipment/EquipmentConditionBar";
import { getCollaboratorAssignmentLabel } from "../../content/collaboratorRoles";
import { isCourseXUnlocked } from "../../content/upgrades";
import { getSchoolYear } from "../../game/calendar";
import { getAvailableSwords, getEffectiveDamagedSwords } from "../../game/equipment";
import { useGameStateSlices } from "../../game/GameStateContext";
import { getWorkProductivity } from "../../game/sectorMastery";
import { selectAthleticPreparationInstructorIds } from "../../game/selectors";
import type { Collaborator, GameState } from "../../game/types";
import type { CollaboratorAutomationPresentation } from "./collaboratorAutomationPresentation";
import { shopSetup } from "./gadget/shopModel";
import { getInstructorTeachingEntries } from "./instructorGroupPresentation";
import { InstructorScene } from "./InstructorScene";
import { PhoneSectorIcon } from "./PhoneSectorPanel";
import { SectorScene } from "./SectorScene";
import { workshopSetup } from "./workshop/workshopModel";

function Lesson({ state, teacher }: { state: GameState; teacher?: Collaborator }) {
  const pupils = teacher ? getInstructorTeachingEntries(state, isCourseXUnlocked(state.upgrades))
    .filter(entry => entry.instructorId === teacher.id) : [];
  const count = pupils.length;
  const athletics = teacher && !count && selectAthleticPreparationInstructorIds(state).has(teacher.id);
  return (
    <>
      <InstructorScene key={teacher?.id} studentsInCourses={count} activeMembers={state.school.activeMembers}
        school={teacher && { entries: pupils, contacts: state.contacts, collaborators: state.collaborators,
          memberGroups: state.memberGroups, appearancePurchases: state.appearancePurchases }}
        schoolYear={getSchoolYear(state.school.currentMonth)} coverage={teacher?.instructorForms ?? []}
        hasInstructors={!!teacher} hasTechnician={!!teacher?.technicianForms?.length} />
      <div className="staff-task">
        {!teacher ? <>
          <strong>Nessun incarico</strong>
          <small>Consulta le maestrie per scegliere.</small>
        </> : athletics ? <>
          <strong>Preparazione atletica</strong>
          <small>Attività continuativa</small>
        </> : <>
          <strong>Lezioni automatiche</strong>
          <small>{count ? `${count} ${count === 1 ? "allievo" : "allievi"}` : "In attesa di un allievo"}</small>
        </>}
      </div>
    </>
  );
}

function repairSummary(equipment: GameState["equipment"]) {
  const broken = getEffectiveDamagedSwords(equipment);
  const available = getAvailableSwords(equipment);
  return `${broken} ${broken === 1 ? "rotta" : "rotte"} · ${available} ${available === 1 ? "disponibile" : "disponibili"}`;
}

export function CollaboratorWork({ collaborator, automation, state: override }: {
  collaborator: Collaborator;
  automation: CollaboratorAutomationPresentation;
  state?: GameState;
}) {
  const role = collaborator.assignment;
  const state = useGameStateSlices(["appearancePurchases", "automation", "collaborators", "contacts",
    "equipment", "gadgets", "memberGroups", "school", "unlocks", "upgrades"], override);
  const { progress, durationMs, progressLabel } = automation;
  const workshop = role === "equipment" ? workshopSetup(state, false, progress) : undefined;
  const repairing = workshop?.task === "sword";
  const detail = repairing ? repairSummary(state.equipment) : automation.detail;
  return (
    <section className="staff-work" aria-label="Attività corrente" data-role={role ?? "free"}>
      <div className="staff-role">
        {role ? <>
          <PhoneSectorIcon role={role} social={state.unlocks.social} />
          {getCollaboratorAssignmentLabel(role, state.unlocks.social)}
          <span>Bonus ×{getWorkProductivity(state, collaborator).toLocaleString("it-IT", { maximumFractionDigits: 3 })}</span>
        </> : <><UserRoundCheck aria-hidden="true" /> Disponibile</>}
      </div>
      {!role || role === "instructor" ? <Lesson state={state} teacher={role ? collaborator : undefined} /> : <>
        <SectorScene role={role} idle={false} social={state.unlocks.social} upgrades={state.upgrades}
          followers={state.school.followers}
          workshop={workshop} shop={role === "gadget" ? shopSetup(state, false) : undefined} />
        <div className="staff-task">
          <strong title={automation.title}>{repairing ? "Riparazione spade" : automation.title}</strong>
          {detail && <small>{role === "events" && progress !== undefined && <MapPin size={14} aria-hidden="true" />}{detail}</small>}
        </div>
        {role === "equipment" ? (
          <EquipmentConditionBar equipment={state.equipment} compact
            ariaLabel={`Condizione attrezzatura del settore di ${collaborator.displayName}`} />
        ) : progress !== undefined && (
          <div className="staff-progress">
            <ProgressBar label={progressLabel ?? automation.title} value={progress} durationMs={durationMs} />
            <b>{Math.round(progress)}%</b>
          </div>
        )}
      </>}
    </section>
  );
}
