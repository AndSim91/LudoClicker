import { ambientMotionStopped, watchSceneMotion } from "../../shared/motion";

export function phase(a: number, b: number, t: number) {
  return Math.max(0, Math.min(1, (t - a) / (b - a)));
}

export function ease(a: number, b: number, t: number) {
  const x = phase(a, b, t);
  return x * x * (3 - 2 * x);
}

export const pulse = (a: number, b: number, c: number, d: number, t: number) => ease(a, b, t) * (1 - ease(c, d, t));

/* Un solo orologio per scena. Il fermo immagine non modifica il punto di ripresa. */
export function playScene(
  active: boolean,
  progress: { time: number },
  draw: (seconds: number) => void,
  still: number,
  minFrameMs = 32,
) {
  let frame = 0,
    previous = 0;
  let interval = minFrameMs;
  const tick = (now: number) => {
    if (now - previous >= interval) {
      if (previous) progress.time += Math.min(0.1, (now - previous) / 1000);
      draw(progress.time);
      previous = now;
    }
    frame = requestAnimationFrame(tick);
  };
  const sync = () => {
    cancelAnimationFrame(frame);
    previous = 0;
    if (!active || ambientMotionStopped()) draw(still);
    else {
      // Solo i disegni di contorno: circa 30, 20 o 12 aggiornamenti al secondo.
      const { effects } = document.documentElement.dataset;
      const limit = effects === "essential" ? 80 : effects === "light" ? 50 : effects === "balanced" ? 32 : 0;
      interval = Math.max(limit, minFrameMs);
      draw(progress.time);
      frame = requestAnimationFrame(tick);
    }
  };
  sync();
  if (!active) return;
  const unwatch = watchSceneMotion(sync);
  return () => {
    cancelAnimationFrame(frame);
    unwatch();
  };
}
