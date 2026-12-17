import type { Point } from "./athleteShape";

// Primo piano di profilo. L'origine è sul bacino, la tastiera resta ferma
// quando l'atleta si sporge. I valori dei gesti vanno da 0 a 1.
export interface TypingGesture {
  breath: number;
  sway: number;
  typing: number;
  nod: number;
  nearTap: number;
  farTap: number;
  reach: number;
  press: number;
  follow: number;
}

export const DESK_ARM = { widthScale: 4.65, upper: 65, near: 73, far: 78 };

function deskArm(shoulder: Point, hand: Point, length: number) {
  const [x, y] = shoulder;
  const dx = hand[0] - x;
  const dy = hand[1] - y;
  const distance = Math.hypot(dx, dy);
  const a = (DESK_ARM.upper ** 2 - length ** 2 + distance ** 2) / (2 * distance);
  const bend = Math.sqrt(Math.max(0, DESK_ARM.upper ** 2 - a ** 2));
  const elbow: Point = [x + (a * dx - bend * dy) / distance, y + (a * dy + bend * dx) / distance];
  return { shoulder, elbow, hand };
}

/** Digitazione a due mani e pressione di un tasto lontano. */
export function typeAtDesk(g: TypingGesture) {
  const { breath, follow, reach, press, typing, nod } = g;
  const far: Point = [
    140 + 35 * reach - 6 * follow + typing * 5 * g.sway,
    -51.7 - 7.6 * g.farTap + 5.6 * press - 9.7 * Math.sin(reach * Math.PI),
  ];
  const near: Point = [104 + 7 * typing * breath - 6 * follow, -44.3 - 7.2 * g.nearTap - reach * 2.7];
  return workAtDesk({ breath, sway: g.sway, nod, reach, follow, lean: typing, near, far });
}

/** Lavoro al banco con le due prese espresse rispetto al bacino. */
export function workAtDesk(g: Pick<TypingGesture, "breath" | "sway" | "nod" | "reach" | "follow"> & {
  lean: number;
  near: Point;
  far: Point;
}) {
  const { breath, follow, reach, nod, near, far } = g;
  const lean = 8 + 1.24 * breath + 1.4 * g.lean - 8.1 * follow + 2 * reach;
  const angle = (lean * Math.PI) / 180;
  const hip: Point = [1.6 * g.sway, 1.6 * breath];
  const scale = 5.1;
  const shoulder = (x: number): Point => [
    hip[0] + scale * (Math.cos(angle) * x + 21 * Math.sin(angle)),
    hip[1] + scale * (Math.sin(angle) * x - 21 * Math.cos(angle)),
  ];
  return {
    hip,
    lean,
    scale,
    head: [1.83 - 0.95 * follow + 0.4 * reach + nod * 0.16, 0.52 + nod * 0.25 - 0.83 * follow] as Point,
    tilt: 4 + nod - 15 * follow,
    hair: 4 * breath - follow * 6.2 + reach * 5 + nod,
    near: deskArm(shoulder(-3.3), near, DESK_ARM.near),
    far: deskArm(shoulder(5), far, DESK_ARM.far),
  };
}
