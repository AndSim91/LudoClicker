import { motionReduced } from "../../shared/motion";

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
  const tick = (now: number) => {
    if (now - previous >= minFrameMs) {
      if (previous) progress.time += Math.min(0.1, (now - previous) / 1000);
      draw(progress.time);
      previous = now;
    }
    frame = requestAnimationFrame(tick);
  };
  const sync = () => {
    cancelAnimationFrame(frame);
    previous = 0;
    if (!active || motionReduced()) draw(still);
    else {
      draw(progress.time);
      frame = requestAnimationFrame(tick);
    }
  };
  sync();
  if (!active) return;
  const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)");
  reduced?.addEventListener?.("change", sync);
  const observer = new MutationObserver(sync);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  return () => {
    cancelAnimationFrame(frame);
    observer.disconnect();
    reduced?.removeEventListener?.("change", sync);
  };
}
