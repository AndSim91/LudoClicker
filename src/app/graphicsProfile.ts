import type { FrameSample } from "./frameRate";

const levels = ["full", "balanced", "light", "essential", "minimal"] as const;
export type EffectsLevel = (typeof levels)[number];
const retryAfter = [10, 30, 60, 120];

/** Un profilo per schermata. I tentativi falliti pesano solo sul passaggio che li ha causati. */
export function createGraphicsProfile() {
  let index = 0;
  const failures = levels.map(() => 0);
  let slow = 0;
  let critical = 0;
  let fast = 0;
  let steady = 0;
  let sinceUpgrade = Infinity;

  function resetSamples() {
    slow = critical = fast = steady = 0;
  }

  function observe({ fps, longFrames, longFrameMs }: FrameSample) {
    // Anche a 50 FPS medi si possono vedere più blocchi nello stesso secondo.
    const uneven = longFrames >= 3 && longFrameMs >= 180;
    const smooth = fps >= 30 && longFrameMs < 100;
    slow = fps < 30 || uneven ? slow + 1 : 0;
    critical = fps < 18 ? critical + 1 : 0;
    fast = smooth && fps >= 45 ? fast + 1 : 0;
    steady = smooth ? steady + 1 : 0;
    sinceUpgrade++;

    if (critical >= 2 || slow >= 3) {
      if (sinceUpgrade <= 6) {
        failures[index + 1] = Math.min(failures[index + 1] + 1, retryAfter.length - 1);
      }
      index = Math.min(levels.length - 1, index + (critical >= 2 ? 2 : 1));
      sinceUpgrade = Infinity;
      resetSamples();
      return;
    }

    // Una prova riuscita elimina la penalità. A 30–44 FPS stabili concediamo
    // una prova più prudente anche agli schermi con frequenza limitata.
    if (steady >= 10 && index + 1 < levels.length) failures[index + 1] = 0;
    const wait = retryAfter[failures[index]];
    if (index > 0 && (fast >= wait || steady >= wait * 3)) {
      index--;
      sinceUpgrade = 0;
      resetSamples();
    }
  }

  return {
    get level() { return levels[index]; },
    observe,
    resetSamples,
  };
}
