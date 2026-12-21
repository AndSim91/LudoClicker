import { HARBOR } from "../../harbor/harborGeometry";
import type { GymBox } from "../gymBox";
import { glazing, type GymWindow } from "./gymWindows";

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp = (x: number, low: number, high: number) => Math.max(low, Math.min(high, x));
function ease(start: number, end: number, time: number) {
  const x = clamp((time - start) / (end - start), 0, 1);
  return x * x * (3 - 2 * x);
}

type Shot = { ms: number; x: number; y: number; zoom: number; lift: number };
const first: Shot = { ms: 2860, x: .66, y: .72, zoom: .12, lift: 0 };

// Il punto d'interesse cambia durante il passaggio, poi torna visibile l'intero porto.
export function gymShot(threshold: number, window: GymWindow, gaze: number): Shot {
  const bay = (window.x + window.w / 2) / 640;
  switch (threshold) {
    case 25: return { ms: 2760, x: .45, y: .98, zoom: .36, lift: .07 }; // riflessi
    case 50: return { ms: 3260, x: .94, y: .40, zoom: .78, lift: -.07 }; // Lanterna
    case 100: return { ms: 3280, x: .025, y: .77, zoom: .89, lift: .06 }; // Bigo
    case 250: return { ms: 3490, x: .79, y: .96, zoom: .87, lift: .04 }; // traghetto
    case 500: return { ms: 2940, x: .15 + bay * .7, y: .74, zoom: .29, lift: -.07 };
    case 1_000: return { ms: 3130, x: bay, y: .69, zoom: .52, lift: -.03 };
    case 2_000: return { ms: 3280, x: bay, y: 1, zoom: .53, lift: .04 };
    case 3_000: return { ms: 3250, x: clamp(.36 + gaze, .06, .94), y: .19, zoom: .43, lift: .04 };
    case 5_000: return { ms: 3650, x: gaze < .5 ? .96 : .04, y: .68, zoom: .54, lift: .03 };
    case 10_000: return { ms: 3760, x: .29 + .4 * gaze, y: .07, zoom: .49, lift: -.05 };
    default: return first;
  }
}

export interface GymViewport {
  width: number;
  height: number;
  pane: GymBox;
}

// Le misure iniziali sono quelle del vetro sullo schermo, dopo lo scorrimento orizzontale.
// La palestra si avvicina al vetro. Il telaio la supera lasciando il porto sempre in scala.
export function gymCamera(threshold: number, opening: GymWindow, gaze: number) {
  const shot = gymShot(threshold, opening, gaze);
  const { kind, w } = opening;
  const { height: h } = glazing(opening);
  const overhead = kind === "roof" || kind === "dome";
  const arch = kind === "arch";
  const margin = kind === "dome" ? 1.55 : overhead || arch ? 1.32 : 1.12;

  function frame(t: number, { width, height, pane }: GymViewport) {
    const approach = ease(0, .61, t);
    const pass = ease(.32, .815, t);
    const out = ease(.63, 1, t);
    const viewHeight = mix(height, width * HARBOR.height / HARBOR.width, ease(.16, .84, t));
    const scale = Math.max(viewHeight / height, 1 + 1.46 * ease(.018, .58, t) + 1.2 * ease(.35, .8, t));
    const cx = pane.x + pane.w / 2;
    const cy = pane.y + pane.h / 2;
    const focus = cx + (overhead ? (gaze - .5) * pane.w * .55 : 0);
    const lift = height * Math.sin(approach * Math.PI) * shot.lift;
    const x = clamp(width / 2 - scale * mix(width / 2, focus, approach), width * (1 - scale), 0);
    const y = clamp(viewHeight / 2 - scale * (mix(height / 2, cy, approach) + lift), viewHeight - height * scale, 0);

    const pw = mix(pane.w * scale, width * margin, pass);
    const ph = mix(pane.h * scale, viewHeight * (arch ? 1.6 : margin), pass)
      + (arch ? height * Math.sin(pass * Math.PI) : 0);
    const left = mix(x + cx * scale, width / 2, pass) - pw / 2;
    const top = mix(y + cy * scale, viewHeight / 2, pass) - ph / 2;
    const sx = pw / w;
    const sy = ph / h;

    // Solo la parte visibile deve essere coperta. I montanti possono uscire dall'inquadratura.
    const visibleW = Math.min(width, left + pw) - Math.max(0, left);
    const visibleH = Math.min(viewHeight, top + ph) - Math.max(0, top);
    const startWidth = arch ? 648 * pane.w / w : overhead ? pane.w : pw * 137 / 102;
    const endWidth = width * (1 + shot.zoom * ease(.18, .67, t) * (1 - out));
    const sea = Math.max(visibleW, visibleH * HARBOR.width / HARBOR.height,
      mix(startWidth, endWidth, ease(kind === "room" ? .34 : .05, .66, t))) / HARBOR.width;
    const pan = ease(.38, .93, t);
    const fx = threshold === 5_000 ? mix(shot.x, 1 - shot.x, pan)
      : threshold === 2_000 ? mix(shot.x, .5, pan) : shot.x;
    const fy = threshold === 100 ? shot.y - .4 * out : shot.y;
    const lock = ease(.08, .65, t);
    const tx = Math.max(0, -left) + (visibleW - HARBOR.width * sea) * mix(arch ? opening.x / 574 : .85, fx, lock);
    const ty = Math.max(0, -top) + (visibleH - HARBOR.height * sea) * mix(overhead ? .02 : arch ? .71 : .5, fy, lock);
    const slide = ease(.39, .75, t);
    return {
      viewHeight,
      room: `translate(${x}px, ${y}px) scale(${scale})`,
      pane: { x: left, y: top, sx, sy },
      city: { x: tx / sx, y: ty / sy, sx: sea / sx, sy: sea / sy },
      bars: `translate(${(gaze < .5 ? 1 : -1) * slide * w * (overhead ? .2 : .55)} ${-slide * h * .56})`,
      glass: 1 - ease(.49, .74, t),
      opacity: ease(.015, overhead ? .43 : .26, t),
    };
  }
  return { ms: shot.ms, frame };
}
