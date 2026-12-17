import {
  CENTER_X, CONSTELLATION_PRESTIGES, CONSTELLATION_SLOTS, CROWN, STAR_SCHOOLS,
} from "../../../content/constellation";
import type { MomentContent } from "../momentContent";
import { ease } from "../../people/sceneMotion";
import { seededRoll } from "../../tournaments/finalDuel";

export type Foundation = Extract<MomentContent, { kind: "foundation" }>;
export const COMPLETION = CONSTELLATION_PRESTIGES + 1;
export const foundationDuration = (number: number) => number === COMPLETION ? 9_100 : 7_500;
export const camera = (time: number) => ease(1.04, 2.77, time);

export const light = {
  gold: "url(#fn-gold)", blue: "url(#fn-blue)", white: "url(#fn-white)",
};

const random = seededRoll("scia");
export const sparks = Array.from({ length: 154 }, () => ({
  angle: random() * Math.PI * 2, depth: random(), offset: random(), radius: .4 + random() * 1.24,
}));

// Il disegno è nello stesso spazio dello stemma, 184 × 240.
export const SCALE = 1.815;
function project(x: number, y: number) {
  return { x: 600 + (x - CENTER_X) * SCALE, y: 62 + y * SCALE };
}
export const points = CONSTELLATION_SLOTS.map(([, x, y]) => project(x, y));
export const crown = project(...CROWN);

export function labelPoint(school: number, right: boolean) {
  if (school > COMPLETION && right) return crown;
  const section = Math.min(school, COMPLETION) - 1;
  return points.filter((_, i) => STAR_SCHOOLS[i] === section)
    .reduce((a, b) => (right ? b.x > a.x : b.x < a.x) ? b : a);
}

// Una coppia speculare si accende insieme. La scia arriva alla punta a 2,53 s.
// Dopo l'undicesima sede il gruppo nuovo è sopra la lama e il simbolo resta intero.
const rows = [...new Set(points.map(p => p.y))];
export function ignition(i: number, before: number, complete: boolean) {
  if (i === 0) return 2.53;
  const row = rows.indexOf(points[i].y);
  if (i < before) {
    const last = rows.indexOf(points[before - 1].y);
    return 2.77 + (row - 1) * Math.min(.15, .97 / Math.max(1, last - 1));
  }
  return complete ? 4.055 : 3.86 + .17 * (row - rows.indexOf(points[before].y));
}

// Un secondo per leggere le ultime due stelle prima dell'impulso dalle onde alla punta.
export const goldTime = (time: number) => Math.min(time, 4.08) + Math.max(0, time - 5.22);
export const bell = (value: number) => Math.exp(-value * value);
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
