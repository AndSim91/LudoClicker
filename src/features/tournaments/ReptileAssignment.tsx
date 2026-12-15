import { useState } from "react";
import { getCollaboratorAssignmentLabel } from "../../content/collaboratorRoles";
import type { ReptileBarOutlook } from "../../game/reptilePreparation";
import { REPTILE_ROLE_BY_SECTOR, REPTILE_SECTOR_LABELS, getReptileSectorForRole, isReptileBarOpen } from "../../game/reptileSectors";
import type { CollaboratorMasteryRole, GameState, ReptileSector } from "../../game/types";
import { isCollaboratorAssignmentAvailable } from "../../game/unlocks";

export type AssignReptileStaff = (id: string, role: CollaboratorMasteryRole) => void;

/** Un incarico effettivo della scuola, valido anche dopo il torneo. */
export function ReptileAssignment({ state, missing, onAssign, onOpenSchool }: {
  state: GameState;
  missing: ReptileBarOutlook[];
  onAssign?: AssignReptileStaff;
  onOpenSchool?: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const [sector, setSector] = useState<ReptileSector>();
  const [selectedId, setSelectedId] = useState("");
  const automatic = state.collaboratorManagement.automaticShares;
  const options = missing.map((entry) => entry.sector).filter((key) =>
    isCollaboratorAssignmentAvailable(REPTILE_ROLE_BY_SECTOR[key], state.unlocks),
  );
  const target = sector && options.includes(sector) ? sector : options[0];
  const manage = onOpenSchool && (
    <button type="button" className="text-button" onClick={onOpenSchool}>Gestisci collaboratori</button>
  );
  if (!onAssign || !target || !state.collaborators.length || automatic) {
    return (
      <>
        {automatic && <p>Assegnazione automatica attiva. Regola le quote nella Scuola.</p>}
        {manage}
      </>
    );
  }
  if (!editing) {
    return (
      <div className="reptile-staff-actions">
        <button type="button" className="secondary" onClick={() => setEditing(true)}>Assegna qui</button>
        {manage}
      </div>
    );
  }
  const role = REPTILE_ROLE_BY_SECTOR[target];
  const candidates = state.collaborators.filter((person) => person.assignment !== role);
  const selected = candidates.find(({ id }) => id === selectedId);
  const previous = selected && getReptileSectorForRole(selected.assignment);
  const leavesGap = selected && previous && !state.collaborators.some((person) =>
    person.id !== selected.id && person.assignment === selected.assignment,
  ) && (!state.tournaments.reptile.activeEdition || isReptileBarOpen(state, previous));
  function close() {
    setEditing(false);
    setSelectedId("");
    setSector(undefined);
  }
  return (
    <div className="reptile-assignment">
      {options.length > 1 && (
        <select aria-label="Settore da coprire" value={target} onChange={(event) => setSector(event.target.value as ReptileSector)}>
          {options.map((key) => <option key={key} value={key}>{REPTILE_SECTOR_LABELS[key]}</option>)}
        </select>
      )}
      <select aria-label="Collaboratore da assegnare" value={selected?.id ?? ""} onChange={(event) => setSelectedId(event.target.value)}>
        <option value="">Scegli un collaboratore</option>
        {candidates.filter((person) => !person.assignment).map(({ id, displayName }) =>
          <option key={id} value={id}>{displayName} · Libero</option>,
        )}
        {candidates.map(({ id, displayName, assignment }) => assignment && (
          <option key={id} value={id}>{displayName} · {getCollaboratorAssignmentLabel(assignment, state.unlocks.social)}</option>
        ))}
      </select>
      <div aria-live="polite">
        <p>L’incarico nel settore {REPTILE_SECTOR_LABELS[target]} resta valido anche dopo il torneo.</p>
        {leavesGap && <p>Il settore {REPTILE_SECTOR_LABELS[previous]} resterà scoperto.</p>}
        {selected?.assignment === "events" && <p>L’eventuale evento automatico in corso verrà annullato.</p>}
      </div>
      <div className="reptile-staff-actions">
        <button type="button" className="primary" disabled={!selected} onClick={() => {
          if (!selected) return;
          onAssign(selected.id, role);
          close();
        }}>
          Conferma incarico
        </button>
        <button type="button" className="text-button" onClick={close}>Annulla</button>
      </div>
    </div>
  );
}
