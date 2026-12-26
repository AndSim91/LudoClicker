import { useState } from "react";
import { SlidersHorizontal } from "lucide-react";
import { AssignmentLevelsDialog } from "./AssignmentLevelsDialog";
import { getCollaboratorAssignmentLabel } from "../../content/collaboratorRoles";
import {
  AUTOMATIC_MAX_LEVEL,
  getAutomaticAssignmentRoles,
  getAutomaticSectorCounts,
  getAutomaticShareLevel,
} from "../../game/collaboratorManagement";
import { useGameStateSlices } from "../../game/GameStateContext";
import type { CollaboratorMasteryRole, GameState } from "../../game/types";

/** Shown instead of the full name when the panel is phone-narrow. */
const SHORT_LABELS: Partial<Record<string, string>> = {
  Redazione: "Redaz.",
  Attrezzatura: "Attrezz.",
  Istruttore: "Istrutt.",
};

const NOTCHES = Array.from({ length: AUTOMATIC_MAX_LEVEL }, (_, index) => index + 1);

export function AutomaticAssignmentControl({
  compact,
  state: stateOverride,
  onToggle,
  onChangeShare,
}: {
  compact?: boolean;
  state?: GameState;
  onToggle: (enabled: boolean) => void;
  onChangeShare: (assignment: CollaboratorMasteryRole, level: number) => void;
}) {
  const state = useGameStateSlices(
    ["collaboratorManagement", "collaborators", "unlocks"],
    stateOverride,
  );
  const [selected, setSelected] = useState<CollaboratorMasteryRole | null>(null);
  const shares = state.collaboratorManagement.automaticShares;
  const counts = getAutomaticSectorCounts(state);
  const sectors = getAutomaticAssignmentRoles(state).map(role => {
    const label = getCollaboratorAssignmentLabel(role, state.unlocks.social);
    return { role, label, level: getAutomaticShareLevel(shares?.[role]), people: counts[role] };
  });
  const finishingLessons = Object.keys(state.collaboratorManagement.automaticPendingMoves ?? {}).length;
  const help = shares
    ? "Tocca una barra per regolare i livelli di tutti i settori."
    : "Divide i collaboratori tra i settori con delle barre di impegno, nuovi arrivati compresi.";
  const finishingText = `${finishingLessons} ${finishingLessons === 1 ? "finisce" : "finiscono"} le lezioni, poi ${finishingLessons === 1 ? "cambia" : "cambiano"} settore`;

  return (
    <section className={`automatic-assignment${shares ? " is-on" : ""}`} aria-labelledby="automatic-assignment-title">
      <header>
        <label className="switch-toggle" title={help}>
          <input
            type="checkbox"
            checked={Boolean(shares)}
            onChange={(event) => onToggle(event.currentTarget.checked)}
            aria-label="Assegnazione automatica"
            aria-describedby="automatic-assignment-help"
          />
          <strong id="automatic-assignment-title">{compact ? "Auto" : "Assegnazione automatica"}</strong>
        </label>
        <p id="automatic-assignment-help" className={shares ? "sr-only" : undefined}>{help}</p>
        {shares && !compact && <button className="assignment-edit" type="button" aria-haspopup="dialog"
          onClick={() => setSelected(sectors[0].role)}>
          <SlidersHorizontal size={16} aria-hidden="true" /> Livelli
        </button>}
      </header>
      {shares && <>
        <ul className="automatic-assignment-shares" aria-label="Impegno dei settori">
          {sectors.map(({ role, label, level, people }) => (
            <li key={role}>
              <button type="button" aria-haspopup="dialog" onClick={() => setSelected(role)}
                aria-label={`Impegno di ${label}: ${level} su ${AUTOMATIC_MAX_LEVEL}, ${people} ${people === 1 ? "assegnato" : "assegnati"}. Modifica livelli`}>
                <strong className="automatic-assignment-label">
                  <span className="is-full">{label}</span>
                  <span className="is-short">{SHORT_LABELS[label] ?? label}</span>
                </strong>
                <span className="automatic-assignment-effort">
                  {NOTCHES.map(notch => <i key={notch} className={notch <= level ? "is-filled" : undefined} />)}
                </span>
                <span className="automatic-assignment-people">{people}</span>
              </button>
            </li>
          ))}
        </ul>
        {finishingLessons > 0 && <small className="automatic-assignment-finishing">{finishingText}</small>}
        {selected && <AssignmentLevelsDialog sectors={sectors} initial={selected}
          onChange={onChangeShare} onClose={() => setSelected(null)} />}
      </>}
    </section>
  );
}
