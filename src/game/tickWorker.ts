import { gameReducer } from "./engine";
import { applyTickChanges, tickChanges } from "./tickChanges";
import { getTrainingPreviews } from "./trainingPreviews";
import type { TickRequest, TickResponse } from "./backgroundTicks";
import type { GameState } from "./types";

let state: GameState;
self.onmessage = ({ data }: MessageEvent<TickRequest>) => {
  const before = "initial" in data ? data.initial : applyTickChanges(state, data.changes);
  state = gameReducer(before, data.action);
  const response: TickResponse = {
    changes: tickChanges(before, state),
    previews: data.previews ? getTrainingPreviews(state) : undefined,
  };
  self.postMessage(response);
};
