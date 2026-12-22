import type { FormId } from "../../../game/types";
import {
  applyBoutEvent, LATERAL_CUT, startBoutView, type BoutSide, type BoutView,
} from "../../arena/boutChoreography";
import { bladeContact, prepareBoutMotion } from "../../arena/boutFrame";
import { athleteProfile, type AthleteProfile, type PairProfiles } from "../../people/athleteMotion";
import { CELESTIAL_CREAM } from "../../people/athleteUniform";
import { ease, phase } from "../../people/sceneMotion";

export const DURATION_MS = 5_000;
export const lights = { a: "#ffffff", b: "#ffffff" };

function fighter(form: FormId, gender: "male" | "female"): AthleteProfile {
  return { ...athleteProfile([form], form), gender, uniform: CELESTIAL_CREAM };
}

type Move = [at: number, ms: number, left: number, right: number,
  ...attack: [] | [attacker: BoutSide, height: number | "lateral"]];
type Beat = { at: number; view: BoutView; strike?: number };

// Il torneo non è ancora risolto. I tre assalti sono dimostrativi e non
// consumano estrazioni della partita, neppure saltando dei fotogrammi.
function duel(profiles: PairProfiles, spread: number, moves: Move[]) {
  const stage = { left: -spread, right: spread };
  let view = startBoutView(), recovery = 0;
  const beats: Beat[] = [{ at: 0, view }];
  moves.forEach(([at, ms, left, right, attacker, height], i) => {
    const action: BoutView["action"] = !attacker || height === undefined ? undefined
      : height === "lateral" ? { kind: "finish", attacker, x: 40, ...LATERAL_CUT }
      : { kind: "cross", attacker, height };
    view = applyBoutEvent(view, {
      type: "move", t: at, ms, steps: [left, right], action,
      recovery: attacker ? undefined : ++recovery,
      prepare: attacker ? undefined : moves[i + 1]?.[4],
    });
    beats.push({ at, view, strike: action?.kind === "cross" ? at + ms : undefined });
  });
  return {
    stage, profiles,
    beats: beats.map(beat => ({ ...beat, motion: prepareBoutMotion(stage, profiles, beat.view) })),
  };
}

export const center = duel([fighter("form-3-long", "female"), fighter("form-7", "male")], 57, [
  [660, 575, 21, -12, "a", 95], [1405, 430, 9, -2],
  [1835, 430, 7, -27, "b", 105], [2385, 270, 7, -10],
  [2655, 510, 10, 7, "a", "lateral"], [3165, 460, -2, 3],
  [3625, 500, 27, -23, "b", 95],
]);

export const left = duel([fighter("form-5-staff", "male"), fighter("form-3-long", "female")], 52, [
  [310, 490, 15, -9, "b", 99], [920, 520, 1, 1],
  [1440, 535, 13, -14, "a", 96], [2130, 530, -4, 1],
  [2660, 470, 15, -19, "b", 102], [3270, 530, -1, 2],
  [3800, 480, 18, -16, "a", 97], [4400, 510, 1, -1],
]);

export const right = duel([fighter("form-6", "female"), fighter("form-3-double", "male")], 51, [
  [520, 470, 23, -7, "a", 101], [1140, 440, 0, 2],
  [1580, 565, 13, -15, "b", 99], [2250, 515, 3, -2],
  [2765, 560, 10, -19, "b", 102], [3460, 540, -3, 1],
  [4000, 490, 16, -14, "a", 98], [4600, 400, 1, -1],
]);

export type Duel = ReturnType<typeof duel>;

export function atTime({ beats, stage, profiles }: Duel, time: number) {
  const ms = time * 1000;
  let index = 0;
  while (index + 1 < beats.length && beats[index + 1].at <= ms) index++;
  const { at, view, strike, motion } = beats[index];
  const progress = view.moveMs ? phase(at, at + view.moveMs, ms) : 1;
  const frame = motion(progress);
  const pair = { view, stage, profiles, progress, frame, sabers: lights };
  // Il bagliore segue il primo contatto. Nel recupero restano solo le
  // scintille già partite dal punto in cui le lame si sono fermate.
  const hit = strike ? beats[index] : beats[index - 1];
  if (!hit?.strike) return { pair };
  const point = bladeContact(strike ? frame : hit.motion(1), profiles);
  if (!point) return { pair };
  return { pair, impact: { ...point, age: time - hit.strike / 1000, live: !!strike, last: index === beats.length - 1 } };
}

export const wave = (a: number, b: number, t: number) => Math.sin(Math.PI * phase(a, b, t));

export function camera(t: number) {
  const zoom = 1 + .161 * ease(.39, 1.37, t) - .162 * ease(1.47, 2.05, t)
    + .125 * ease(1.885, 2.495, t) - .124 * ease(2.6, 3.54, t)
    + .214 * ease(3.43, 4.52, t) - .035 * ease(4.09, 4.25, t);
  const slide = 14 * wave(1.77, 2.79, t) - 10 * wave(.63, 1.66, t);
  return {
    front: `translate(${640 + slide} ${541 + 33 * (zoom - 1)}) scale(${zoom}) translate(-640 -541)`,
    back: `translate(640 357) scale(${1 + (zoom - 1) * .075}) translate(-640 -357)`,
  };
}
