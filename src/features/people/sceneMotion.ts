import { motionReduced, watchSceneMotion } from "../../shared/motion";
import { sceneQuality } from "../../shared/graphicsQuality";

export function phase(a: number, b: number, t: number) {
  return Math.max(0, Math.min(1, (t - a) / (b - a)));
}

export function ease(a: number, b: number, t: number) {
  const x = phase(a, b, t);
  return x * x * (3 - 2 * x);
}

export const pulse = (a: number, b: number, c: number, d: number, t: number) => ease(a, b, t) * (1 - ease(c, d, t));

/** Il fondale condivide l'orologio dell'azione, ma conserva la sua fase quando viene fermato. */
export function backgroundLayer(draw: (seconds: number) => void) {
  let previous: number | undefined;
  let time = 0;
  let lastDraw = 0;
  return (now: number) => {
    const fps = sceneQuality().backgroundFps;
    if (previous === undefined || now < previous) {
      time = now;
    } else {
      const elapsed = now - previous;
      previous = now;
      if (!fps) return;
      time += elapsed;
      if (time - lastDraw < 1 / fps - 0.001) return;
    }
    previous = now;
    lastDraw = time;
    draw(time);
  };
}

/** Aggiorna il numero di particelle solo al cambio di livello. */
export function particleLayer(nodes: NodeListOf<SVGElement>) {
  let count = nodes.length;
  return (paint: (node: SVGElement, index: number) => void) => {
    const next = Math.round(nodes.length * sceneQuality().particles);
    if (next !== count) {
      for (let i = Math.min(next, count); i < Math.max(next, count); i++) {
        nodes[i].style.display = i < next ? "" : "none";
      }
      count = next;
    }
    for (let i = 0; i < count; i++) paint(nodes[i], i);
  };
}

// Due turni di pari durata. Separiamo le due scene con più elementi mobili
// (bottega e officina) anche se si riattivano in momenti diversi.
export function playSectorScene(
  root: SVGSVGElement,
  active: boolean,
  progress: { time: number },
  draw: (seconds: number) => void,
  still: number,
) {
  const card = root.closest<HTMLElement>(".collaborator-sector-card, .phone-sector-card");
  if (!card) return playScene(active, progress, draw, still);
  const role = card.dataset.sector;
  const phase = role === "equipment" || role === "events" ? 0.5 : 0;
  return playScene(active, progress, draw, still, 1_000 / 30, phase);
}

/** Un solo orologio per scena. Cambiare qualità non riavvia l'azione. */
export function playScene(
  active: boolean,
  progress: { time: number },
  draw: (seconds: number) => void,
  still: number,
  minFrameMs = 0,
  phase?: number,
) {
  if (!active) {
    draw(still);
    return;
  }
  let frame = 0;
  let previous: number | undefined;
  let next = 0;
  let interval = 0;
  let initialized = false;
  let reduced = false;
  const deadline = (now: number) => {
    if (phase === undefined) return (next && now - next < interval ? next : now) + interval;
    // Tempo comune del browser. Un fotogramma saltato non deve
    // riallineare le due coppie né causare un recupero.
    return (Math.floor((now + 0.75) / interval - phase) + 1 + phase) * interval;
  };
  const tick = (now: number) => {
    if (now + 0.75 >= next) {
      if (previous !== undefined) progress.time += Math.min(0.1, (now - previous) / 1000);
      draw(progress.time);
      previous = now;
      // Conserva il resto tra due frame, anche su schermi a 90, 120 o 144 Hz.
      next = deadline(now);
    }
    frame = requestAnimationFrame(tick);
  };
  const sync = () => {
    const manual = motionReduced();
    const fps = sceneQuality().sceneFps;
    const period = !manual && !document.hidden && fps ? Math.max(minFrameMs, 1000 / fps) : 0;
    if (initialized && interval === period && manual === reduced) return;
    if (!initialized || reduced !== manual) draw(manual || (!fps && !progress.time) ? still : progress.time);
    initialized = true;
    reduced = manual;
    if (!period) {
      cancelAnimationFrame(frame);
      previous = undefined;
    } else if (!interval) {
      frame = requestAnimationFrame(tick);
    }
    interval = period;
    next = previous !== undefined && phase !== undefined ? deadline(previous) : 0;
  };
  sync();
  const unwatch = watchSceneMotion(sync);
  document.addEventListener("visibilitychange", sync);
  return () => {
    cancelAnimationFrame(frame);
    document.removeEventListener("visibilitychange", sync);
    unwatch();
  };
}
