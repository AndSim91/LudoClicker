import { ArrowDown, ArrowUp, ChevronDown, ChevronsRight, GripVertical, UsersRound } from "lucide-react";
import { useState } from "react";
import { getCollaboratorAssignmentLabel } from "../../content/collaboratorRoles";
import {
  getUpgradeEffectTotal,
  isOperationalPrioritiesUnlocked,
} from "../../content/upgrades";
import {
  getShiftRow,
  getShiftShare,
  getShiftSummary,
} from "../../game/collaboratorFallback";
import { useGameStateSlices } from "../../game/GameStateContext";
import type { CollaboratorMasteryRole, GameState } from "../../game/types";

export function ShiftControl({
  state: stateOverride,
  onMove,
}: {
  state?: GameState;
  onMove: (assignment: CollaboratorMasteryRole, toIndex: number) => void;
}) {
  const state = useGameStateSlices(
    ["acquisitionEvents", "collaboratorManagement", "collaborators", "contacts", "emails", "equipment", "gadgets", "school", "tournaments", "unlocks", "upgrades"],
    stateOverride,
  );
  const [dragged, setDragged] = useState<CollaboratorMasteryRole | null>(null);
  const shifts = getUpgradeEffectTotal(state.upgrades, "collaboratorFallbackTier") > 0;
  const movable = isOperationalPrioritiesUnlocked(state.upgrades);
  if (!shifts && !movable) return null;

  const row = getShiftRow(state);
  const full = state.collaboratorManagement.operationalPriorities;
  const summary = shifts ? getShiftSummary(state) : undefined;
  const share = Math.round(getShiftShare(state) * 100);
  const title = shifts && movable ? "Turni e precedenza" : shifts ? "Turni" : "Precedenza";
  const label = (role: CollaboratorMasteryRole) => getCollaboratorAssignmentLabel(role, state.unlocks.social);
  const helpers = summary?.helpers ?? [];
  const receiving = helpers.length ? summary?.receiver : undefined;
  const message = receiving
    ? `${label(receiving)} riceve aiuto da ${helpers.length} ${helpers.length === 1 ? "collaboratore" : "collaboratori"}`
    : summary?.receiver ? "Nessun aiuto in corso" : "In attesa di attività";
  const moveTo = (role: CollaboratorMasteryRole, target: CollaboratorMasteryRole) =>
    onMove(role, full.indexOf(target));

  return (
    <details className="shift-control">
      <summary>
        <span className="shift-title">
          <UsersRound size={18} aria-hidden="true" />
          <strong>{title}</strong>
          {shifts && <b>{share}%</b>}
          <ChevronDown size={18} aria-hidden="true" />
        </span>
        {shifts && <span className={receiving ? "shift-flow active" : "shift-flow"}>{message}</span>}
        <span className="shift-order">
          {row.map((role, index) => (
            <span key={role} className={receiving === role ? "active" : undefined}>
              {index > 0 && <ChevronsRight size={13} aria-hidden="true" />}{label(role)}
            </span>
          ))}
        </span>
      </summary>
      <div className="shift-details">
        <p>Chi è in cima usa per primo fondi e spade.{shifts && ` Chi è fermo offre il ${share}% della sua resa al primo settore attivo. Gli istruttori possono solo dare aiuto.`}</p>
        <ol aria-label="Ordine di precedenza">
          {row.map((role, index) => {
            const giving = helpers.filter(person => person.assignment === role).length;
            const idle = summary?.idleRoles.has(role);
            const staffed = state.collaborators.some(person => person.assignment === role);
            const status = giving ? `${giving} in aiuto` : idle ? "In attesa" : !staffed ? "Nessun addetto" : "Al lavoro";
            return (
              <li key={role} className={dragged === role ? "dragging" : undefined}
                draggable={movable}
                onDragStart={event => {
                  setDragged(role);
                  event.dataTransfer.setData("text/plain", role);
                  event.dataTransfer.effectAllowed = "move";
                }}
                onDragOver={event => { if (dragged) event.preventDefault(); }}
                onDrop={event => {
                  event.preventDefault();
                  if (dragged && dragged !== role) moveTo(dragged, role);
                  setDragged(null);
                }}
                onDragEnd={() => setDragged(null)}>
                {movable && <GripVertical className="shift-grip" size={16} aria-hidden="true" />}
                <b>{index + 1}</b>
                <span>
                  <strong>{label(role)}</strong>
                  {shifts && (receiving === role
                    ? <small className="active">+{helpers.length} in aiuto</small>
                    : <small>{status}</small>)}
                </span>
                {movable && <>
                  <button type="button" disabled={index === 0} aria-label={`${label(role)}: passa avanti`}
                    onClick={() => moveTo(role, row[index - 1])}><ArrowUp size={18} /></button>
                  <button type="button" disabled={index === row.length - 1} aria-label={`${label(role)}: passa indietro`}
                    onClick={() => moveTo(role, row[index + 1])}><ArrowDown size={18} /></button>
                </>}
              </li>
            );
          })}
        </ol>
        {!movable && <p>Sblocca «Priorità operative» per cambiare l’ordine.</p>}
      </div>
    </details>
  );
}
