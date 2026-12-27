import { useGameSelector } from "../../game/GameStateContext";
import type { GameState } from "../../game/types";

export function AutomaticTeaching({ state, onChange }: {
  state?: GameState;
  onChange: (enabled: boolean) => void;
}) {
  const enabled = useGameSelector(game => game.automation.autoTeachingEnabled, state);
  return (
    <label className={`instructor-auto-teaching-toggle${enabled ? "" : " is-disabled"}`}>
      <span>
        <strong>Insegnamento automatico</strong>
        <small>{enabled ? "Addebito all’avvio dei corsi" : "Nuovi corsi automatici in pausa"}</small>
      </span>
      <input type="checkbox" aria-label="Insegnamento automatico" checked={enabled}
        onChange={event => onChange(event.target.checked)} />
    </label>
  );
}
