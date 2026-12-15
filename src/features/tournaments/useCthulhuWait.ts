import { monthsUntilChallenge } from "../../game/cthulhu";
import { useGameTime } from "../../game/GameTimeContext";
import type { GameState } from "../../game/types";

/** La scheda e il pulsante di sfida devono scadere nello stesso mese di gioco. */
export function useCthulhuWait(state: GameState) {
  const last = state.finale?.cthulhu;
  const now = useGameTime(Boolean(last && last.retryAtMonth > state.school.currentMonth), 500);
  return Math.ceil(monthsUntilChallenge(state, now) - 1e-9);
}
