export interface FrameSample {
  fps: number;
  sustainedFps: number;
  uneven: boolean;
  stalled: boolean;
}

// In mezzo secondo basta un fotogramma in meno per leggere 58 invece di 60.
export const NEAR_60_FPS = 58;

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
  let secondLongest = 0;
  let jumps = 0;
  let lastGap = 0;
  let longest = 0;

  function restart(now?: number) {
    start = now;
    previous = now ?? 0;
    frames = fast = late = jumps = lastGap = longest = secondLongest = 0;
  }

  function sample(now: number) {
    frame = requestAnimationFrame(sample);
    if (start === undefined) return restart(now);
    const gap = now - previous;
    previous = now;
    frames++;
    secondLongest = Math.max(secondLongest, Math.min(longest, gap));
    longest = Math.max(longest, gap);
    if (gap <= 20) fast++;
    if (gap > 23) late++;
    if (lastGap && Math.abs(lastGap - gap) > 10 && Math.max(lastGap, gap) > 23) jumps++;
    lastGap = gap;
    const elapsed = now - start;
    if (elapsed < 499) return;
    // Un caricamento isolato pesa sul contatore, ma da solo non giustifica un taglio.
    const fps = Math.round(frames * 1000 / elapsed);
    const sustainedFps = frames > 1 ? Math.round((frames - 1) * 1000 / (elapsed - longest)) : 0;
    // Vicino ai 60 tolleriamo ritardi entro due fotogrammi (circa 33 ms).
    // Sotto l'obiettivo distinguiamo ancora 30 regolari da un'alternanza fra 16 e 33 ms.
    const uneven = fps >= NEAR_60_FPS
      ? secondLongest > 34
      : (fast >= 2 && late >= 2) || secondLongest > 42 || jumps >= 3;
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
