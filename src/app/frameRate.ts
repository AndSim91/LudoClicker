export interface FrameSample {
  fps: number;
  sustainedFps: number;
  uneven: boolean;
  stalled: boolean;
}

/** Mezzo secondo di fotogrammi reali. Nessun disegno di prova o timer in background. */
export function watchFrameRate(
  report: (sample: FrameSample) => void,
  resetSamples?: () => void,
) {
  let frame = 0;
  let start: number | undefined;
  let previous = 0;
  let frames = 0;
  let fast = 0;
  let late = 0;
  let veryLate = 0;
  let jumps = 0;
  let lastGap = 0;
  let longest = 0;

  function restart(now?: number) {
    start = now;
    previous = now ?? 0;
    frames = fast = late = veryLate = jumps = lastGap = longest = 0;
  }

  function sample(now: number) {
    frame = requestAnimationFrame(sample);
    if (start === undefined) return restart(now);
    const gap = now - previous;
    previous = now;
    frames++;
    longest = Math.max(longest, gap);
    if (gap <= 20) fast++;
    if (gap > 23) late++;
    if (gap > 42) veryLate++;
    if (lastGap && Math.abs(lastGap - gap) > 10 && Math.max(lastGap, gap) > 23) jumps++;
    lastGap = gap;
    const elapsed = now - start;
    if (elapsed < 499) return;
    // Un caricamento isolato pesa sul contatore, ma da solo non giustifica un taglio.
    const fps = Math.round(frames * 1000 / elapsed);
    const sustainedFps = frames > 1 ? Math.round((frames - 1) * 1000 / (elapsed - longest)) : 0;
    // Una cadenza regolare di 33 ms è diversa da un'alternanza fra 16 e 33 ms.
    const uneven = (fast >= 2 && late >= 2) || veryLate >= 2 || jumps >= 3;
    const stalled = longest >= 49;
    restart(now);
    report({ fps, sustainedFps, uneven, stalled });
  }

  function syncVisibility() {
    cancelAnimationFrame(frame);
    restart();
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
