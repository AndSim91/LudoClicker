const levels = ["full", "light", "minimal"] as const;
type EffectsLevel = (typeof levels)[number];
const RECOVERY_SAMPLES = 10;

/** Un campione al secondo della cadenza del browser, indipendente dal tempo di gioco. */
export function watchFrameRate(
  adaptive: boolean,
  report: (fps: number, level: EffectsLevel) => void,
) {
  let frame = 0;
  let start: number | undefined;
  let frames = 0;
  let level = 0;
  let slow = 0;
  let fast = 0;
  let sinceUpgrade = Infinity;
  let recovery = RECOVERY_SAMPLES;

  // Soglie diverse per evitare continui cambi di qualità vicino ai 30 FPS.
  function adjust(fps: number) {
    sinceUpgrade++;
    slow = fps < 30 && level < levels.length - 1 ? slow + 1 : 0;
    fast = fps >= 45 && level > 0 ? fast + 1 : 0;
    if (slow === 3) {
      // Se gli effetti appena riattivati hanno subito rallentato il gioco, aspetta di più.
      recovery = sinceUpgrade <= 6 ? 30 : RECOVERY_SAMPLES;
      level++;
      slow = 0;
    } else if (fast === recovery) {
      level--;
      sinceUpgrade = 0;
      recovery = RECOVERY_SAMPLES;
      fast = 0;
    }
  }

  function sample(now: number) {
    frame = requestAnimationFrame(sample);
    if (start === undefined) {
      start = now;
      return;
    }
    frames++;
    const elapsed = now - start;
    if (elapsed < 1_000) return;
    const fps = Math.round(frames * 1_000 / elapsed);
    start = now;
    frames = 0;
    if (adaptive) adjust(fps);
    report(fps, levels[level]);
  }

  function syncVisibility() {
    cancelAnimationFrame(frame);
    // Il tempo passato in un'altra scheda non conta né come calo né come recupero.
    start = undefined;
    frames = slow = fast = 0;
    if (!document.hidden) frame = requestAnimationFrame(sample);
  }

  syncVisibility();
  document.addEventListener("visibilitychange", syncVisibility);
  return () => {
    cancelAnimationFrame(frame);
    document.removeEventListener("visibilitychange", syncVisibility);
  };
}
