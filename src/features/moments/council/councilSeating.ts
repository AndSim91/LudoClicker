import { NOVICE } from "../../people/athleteMotion";
import { POSES } from "../../people/athletePoses";
import { ease, pulse } from "../../people/sceneMotion";
import { COUNCIL_SEATS, type MomentContent } from "../momentContent";

export const TABLE = { cx: 640, cy: 393, rx: 444, ry: 145 };
export type Council = Extract<MomentContent, { kind: "council" }>;

// Due file speculari lasciano visibile il lato della tavola rivolto alla camera.
const places = Array.from({ length: COUNCIL_SEATS }, (_, index) => {
  const u = 2 * index / (COUNCIL_SEATS - 1) - 1;
  const angle = u * (.98 + .09 * u * u);
  const depth = 1 - Math.cos(angle);
  const x = TABLE.cx + TABLE.rx * Math.sin(angle);
  const y = TABLE.cy - TABLE.ry * Math.cos(angle);
  const facing = x < TABLE.cx ? 1 : -1;
  return {
    index, x, y, facing, scale: 2.94 + depth * 1.49,
    start: Math.abs(angle) * .88 + (index % 2) * .16,
  };
}).sort((a, b) => a.y - b.y);

function takeSeat(place: typeof places[number], person: Council["seats"][number] | undefined, t: number) {
  const { index, x, y, facing, scale, start } = place;
  const time = t - start;
  const approach = ease(0, 1.02, time);
  const settle = ease(.81, 1.54, time);
  const nod = pulse(3.12, 3.55, 3.65, 4.18, t - start * .36);
  const step = Math.sin(approach * Math.PI * 2);
  const distance = 79;
  const dx = (1 - approach) * distance * facing;
  const dy = (1 - settle) * 37 + (1 - approach) * 11 + step * 2;
  const size = scale * (.92 + approach * .08);
  const transform = `translate(${x - dx} ${y - dy}) scale(${size * facing} ${size}) translate(0 -117)`;
  return {
    ...place, transform,
    hands: ease(.89, 1.18, time),
    shape: POSES.restAtTable(settle, nod + .18 * Math.sin(t * 3 + index * 2)),
    feet: approach < 1 ? POSES.fencingStep(distance / scale, approach) : undefined,
    profile: person ?? NOVICE,
    light: {
      index, lit: ease(1.34, 1.68, time),
      x: x + facing * (9 + Math.abs(x - TABLE.cx) * .086), y: y + 43,
    },
  };
}

export function councilSeats(people: Council["seats"], t: number) {
  return places.map((place) => takeSeat(place, people[place.index], t));
}
