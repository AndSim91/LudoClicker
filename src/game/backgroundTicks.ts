import { applyTickChanges, tickChanges, type TickChanges } from "./tickChanges";
import { requestedTrainingPreviews, trainingPreviews, type TrainingPreviews } from "./trainingPreviews";
import type { GameAction, GameState } from "./types";

type Tick = Extract<GameAction, { type: "TICK" }>;
export type TickRequest = { action: Tick; previews: boolean } &
  ({ initial: GameState } | { changes: TickChanges });
export interface TickResponse {
  changes: TickChanges;
  previews?: TrainingPreviews;
}

// Un solo passo in volo. Se il browser non supporta i worker, oppure il
// calcolo fallisce, lo stesso passo torna al reducer della pagina.
export function createBackgroundTicks() {
  if (typeof Worker === "undefined") return;
  let worker: Worker;
  try {
    worker = new Worker(new URL("./tickWorker.ts", import.meta.url), { type: "module" });
  } catch {
    return;
  }
  let stopped = false;
  let mirror: GameState | undefined;
  let timer: number | undefined;
  let pending: ((result?: GameState) => void) | undefined;

  function dispose() {
    stopped = true;
    window.clearTimeout(timer);
    worker.terminate();
    pending = undefined;
  }
  function fallback() {
    const resolve = pending;
    dispose();
    resolve?.();
  }
  worker.onerror = event => {
    event.preventDefault();
    fallback();
  };
  worker.onmessageerror = fallback;
  worker.onmessage = ({ data }: MessageEvent<TickResponse>) => {
    if (!pending || !mirror) return;
    window.clearTimeout(timer);
    mirror = applyTickChanges(mirror, data.changes);
    if (data.previews) trainingPreviews.set(mirror, data.previews);
    const resolve = pending;
    pending = undefined;
    resolve(mirror);
  };
  return {
    dispose,
    run(state: GameState, action: Tick, resolve: (result?: GameState) => void) {
      if (stopped) return resolve();
      pending = resolve;
      const request: TickRequest = {
        ...mirror ? { changes: tickChanges(mirror, state) } : { initial: state },
        action,
        previews: requestedTrainingPreviews.has(state),
      };
      mirror = state;
      timer = window.setTimeout(fallback, 2_000);
      try {
        worker.postMessage(request);
      } catch {
        fallback();
      }
    },
  };
}
