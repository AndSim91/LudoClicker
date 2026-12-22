import type { FrameSample } from "./frameRate";

const levels = ["full", "balanced", "light", "essential", "minimal"] as const;
export type EffectsLevel = (typeof levels)[number];
const RECOVERY_SECONDS = 10;

/** Ogni schermata conserva il proprio livello di qualità. */
export function createGraphicsProfile() {
  let index = 0;
  let slow = 0;
  let critical = 0;
  let steady = 0;

  function resetSamples() {
    slow = critical = steady = 0;
  }

  function observe({ fps, longFrames, longFrameMs }: FrameSample) {
    // Anche a 50 FPS medi si possono vedere più blocchi nello stesso secondo.
    const uneven = longFrames >= 3 && longFrameMs >= 180;
    const smooth = fps >= 30 && longFrameMs < 100;
    slow = fps < 30 || uneven ? slow + 1 : 0;
    critical = fps < 18 ? critical + 1 : 0;
    steady = smooth ? steady + 1 : 0;

    if (critical >= 2 || slow >= 3) {
      index = Math.min(levels.length - 1, index + (critical >= 2 ? 2 : 1));
      resetSamples();
    } else if (index > 0 && steady >= RECOVERY_SECONDS) {
      index--;
      resetSamples();
    }
  }

  return {
    get level() { return levels[index]; },
    observe,
    resetSamples,
  };
}
