import { useCallback, useContext, type ReactNode } from "react";
import { GameStateContext, useGameSelector } from "../../game/GameStateContext";
import { useGameTimeSource, useWallTime } from "../../game/GameTimeContext";
import type { GameState } from "../../game/types";

type Sample = { state: GameState | null; frame: number };

function sameSample(a: Sample, b: Sample) {
  if (!a.state || !b.state) return a.state === b.state;
  const { targets: previous } = a.state.collaboratorManagement;
  const { targets: next, automaticShares } = b.state.collaboratorManagement;
  return a.frame === b.frame &&
    a.state.unlocks.social === b.state.unlocks.social &&
    a.state.unlocks.gadget === b.state.unlocks.gadget &&
    (Boolean(automaticShares) || previous === next || (
      previous.writing === next.writing && previous.events === next.events &&
      previous.equipment === next.equipment && previous.gadget === next.gadget
    ));
}

// Un solo campione al secondo reale per le quattro schede, anche a velocità 5×.
// I comandi ricevono i conteggi dal genitore, le scene conservano il proprio orologio.
export function SectorSnapshot({ live, state, children }: {
  live: boolean;
  state?: GameState;
  children: ReactNode;
}) {
  // SchoolPanel fornisce già un'istantanea quando le schede sono fuori campo.
  const inherited = useContext(GameStateContext);
  const paused = useGameTimeSource()?.isPaused;
  const sample = !live && !paused && !state && !inherited;
  const frame = useWallTime(sample, 1_000);
  const read = useCallback((current: GameState) => ({
    state: sample ? current : null, frame,
  }), [frame, sample]);
  const snapshot = useGameSelector(read, state, sameSample);
  return <GameStateContext value={state ?? inherited ?? snapshot.state}>{children}</GameStateContext>;
}
