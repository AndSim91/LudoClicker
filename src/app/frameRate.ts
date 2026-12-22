export interface FrameSample {
  fps: number;
  longFrames: number;
  longFrameMs: number;
}

/** Un campione al secondo della cadenza del browser, indipendente dal tempo di gioco. */
export function watchFrameRate(
  report: (sample: FrameSample) => void,
  resetSamples?: () => void,
) {
  let frame = 0;
  let start: number | undefined;
  let frames = 0;
  let previous = 0;
  let longFrames = 0;
  let longFrameMs = 0;

  function sample(now: number) {
    frame = requestAnimationFrame(sample);
    if (start === undefined) {
      previous = start = now;
      return;
    }
    const gap = now - previous;
    previous = now;
    if (gap >= 50) {
      longFrames++;
      longFrameMs += gap;
    }
    frames++;
    const elapsed = now - start;
    if (elapsed < 1_000) return;
    report({ fps: Math.round(frames * 1_000 / elapsed), longFrames, longFrameMs });
    start = now;
    frames = longFrames = longFrameMs = 0;
  }

  function syncVisibility() {
    cancelAnimationFrame(frame);
    // Il tempo passato in un'altra scheda non conta né come calo né come recupero.
    start = undefined;
    frames = longFrames = longFrameMs = 0;
    resetSamples?.();
    if (!document.hidden) frame = requestAnimationFrame(sample);
  }

  syncVisibility();
  document.addEventListener("visibilitychange", syncVisibility);
  return () => {
    cancelAnimationFrame(frame);
    document.removeEventListener("visibilitychange", syncVisibility);
  };
}
