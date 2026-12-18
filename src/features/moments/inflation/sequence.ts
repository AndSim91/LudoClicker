import { ease, phase } from "../../people/sceneMotion";
import type { MomentContent } from "../momentContent";

export type Decree = Extract<MomentContent, { kind: "inflation" }>;
export const HIT = 4.72;
export const PAPER = { x: 600, y: 350, angle: -1.2, stampX: 143, stampY: 195, stampAngle: -5.7 };
// L'impronta resta sotto il nuovo prezzo. Il manico entra dal bordo inferiore del tavolo.
export const STAMP_ANCHOR = `translate(${PAPER.stampX} ${PAPER.stampY}) rotate(${PAPER.stampAngle})`;
export const CUP = { x: 1062, y: 505 };

/** Il tasso è una frazione, come nell'evento di settembre. Solo un raddoppio rovescia la tazzina. */
export function inflationImpact(rate: number) {
  const spills = rate === 1;
  return {
    spills,
    durationMs: spills ? 8240 : 7240,
    strength: .1 + .9 * rate,
    lift: 200 + 100 * rate,
    scale: 1.45 + .41 * rate,
  };
}

export type Impact = ReturnType<typeof inflationImpact>;

export const degrees = (radians: number) => radians * 180 / Math.PI;
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const bell = (x: number) => Math.exp(-x * x);
export const oscillation = (t: number, speed: number, decay: number) => t < 0 ? 0 : Math.sin(speed * t) * Math.exp(-decay * t);

export function jump(t: number, duration: number, height: number) {
  const u = phase(0, duration, t);
  return 4 * height * u * (1 - u);
}

// La punta del pennino e i due tratti sul vecchio prezzo seguono le stesse coordinate sul foglio.
export function penTip(time: number) {
  const first = ease(3.21, 3.57, time);
  const turn = ease(3.57, 3.61, time);
  const second = ease(3.61, 3.87, time);
  return {
    first, second,
    x: -222 + 194 * first - 4 * turn - 182 * second,
    y: 110 - 32 * first + 7 * turn + 27 * second,
  };
}

export function stampPose(t: number, impact: Impact) {
  const descent = phase(-.253, 0, t) ** 2.4;
  const exit = phase(.106, .59, t) ** 1.68;
  const flight = 1 - ease(-.71, -.265, t) + exit;
  const scale = mix(1, impact.scale, 1 - descent + exit);
  return {
    x: 333 * flight + (1 - descent) * 76 + oscillation(t, 40, 12) * 4 * impact.strength,
    y: -impact.lift * (1 - descent) - 614 * flight - jump(t, .13, 11 * impact.strength),
    angle: degrees(.21 * (1 - descent) - .36 * flight + .38 * exit),
    scale,
    compression: 1 - (.06 + .1 * impact.strength) * bell((t - .032) / .043),
  };
}

// Al +100% il tempo rallenta per un istante sul bordo della scrivania.
export const coffeeTime = (t: number) => t - .35 * Math.min(1.17, Math.max(0, t - 1.06));

export function fallingCup(t: number) {
  const step = phase(0, .41, t);
  const bounce = phase(.41, .72, t);
  const fall = Math.max(0, t - 1.22);
  const angle = -.23 * Math.sin(step * Math.PI) + .17 * Math.sin(bounce * Math.PI)
    - .44 * ease(.72, .93, t) + .18 * ease(.93, 1.125, t) - .133 * phase(.72, 1.22, t) ** 2
    - 1.9 * fall - 5.3 * fall ** 2;
  // Fino allo sbilanciamento il punto di appoggio del fondo rimane fisso.
  const pivot = t > .72 ? 29 : 0;
  const ground = CUP.y + 67 * step + 49 * bounce;
  return {
    x: CUP.x + 14 * step - 4 * bounce + pivot * (Math.cos(angle) - 1) - 120 * fall ** 2,
    y: ground - jump(t, .41, 100) - jump(t - .41, .31, 37) + pivot * Math.sin(angle) + 829 * fall ** 2,
    ground, angle,
  };
}

export function cupPose(t: number, impact: Impact) {
  if (impact.spills) return fallingCup(t);
  const force = impact.strength;
  const duration = .18 + .19 * force;
  return {
    x: CUP.x + oscillation(t, 25, 6) * 12 * force,
    y: CUP.y - jump(t, duration, 50 * force) - jump(t - duration, duration / 2, 10 * force),
    ground: CUP.y,
    angle: oscillation(t, 24, 5) * .34 * force,
  };
}
