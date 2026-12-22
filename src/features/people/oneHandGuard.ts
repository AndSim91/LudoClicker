import { LIGHT_LENGTH } from "./athleteEquipment";
import { GUARD_HAND, GUARD_TIP, poseArms } from "./athleteMotion";
import type { Arm, Point } from "./athleteShape";
import { derivedGuard } from "./derivedGuard";
import { blend, endpoint, rad, turn } from "./longSwordPose";

// La Forma 4 conserva polso, gomito e diagonale della 3A. Il braccio
// posteriore resta libero. Le coordinate includono la piega del busto.
function highGuard() {
  const { hand, tip, angle, lean, shape } = derivedGuard();
  const project = (point: Point) => turn(point, [0, 127], lean);
  const [shoulder, elbow] = shape.arms[0];
  return { hand, tip, angle, shoulder: project(shoulder), elbow: project(elbow) };
}

// La Forma 6 conserva la guardia normale. La 5 abbassa solo la punta,
// a 8° sopra l'orizzontale. Gli angoli della spada partono dalla verticale.
function normalGuard(form: 5 | 6) {
  const hand = GUARD_HAND;
  const tip = form === 5 ? endpoint(hand, 82, LIGHT_LENGTH.long) : GUARD_TIP;
  const angle = Math.atan2(tip[0] - hand[0], hand[1] - tip[1]) / rad;
  const [[shoulder, elbow]] = poseArms(0, 1, form, hand, tip, false);
  return { hand, tip, angle, shoulder, elbow };
}

const guards = { 4: highGuard(), 5: normalGuard(5), 6: normalGuard(6) };

export function oneHandGuard(form: 4 | 5 | 6, x = 0, facing: 1 | -1 = 1) {
  const pose = guards[form];
  const place = ([dx, y]: Point): Point => [x + facing * dx, y];
  const hand = place(pose.hand);
  const arm: Arm = [place(pose.shoulder), place(pose.elbow), hand];
  return { hand, tip: place(pose.tip), angle: pose.angle * facing, arm };
}

export const FREE_ARM: Arm = [[-5.5, 107], [-11, 115], [-12, 124]];

// Nei tagli a due mani di Forma 6 il braccio libero raggiunge l'elsa
// solo dopo l'uscita dalla guardia. Il fendente inverso resta a una mano.
export function releaseGrip(x: number, facing: 1 | -1, [front, rear]: Arm[], tip: Point, weight: number): Arm[] {
  const [shoulder, elbow, wrist] = front;
  const [single] = poseArms(x, facing, 6, wrist!, tip, false);
  if (weight === 1) return [single];
  const towardRest = (i: 0 | 1 | 2) => {
    const [dx, y] = FREE_ARM[i]!;
    return blend(rear[i]!, [x + facing * dx, y], weight);
  };
  const bend = towardRest(1);
  bend[1] += 3 * Math.sin(Math.PI * weight);
  return [
    [blend(shoulder, single[0], weight), blend(elbow, single[1], weight), wrist],
    [towardRest(0), bend, towardRest(2)],
  ];
}

/** Vicino alla guancia il gomito resta sotto il polso, anche nel primo
 * e nell'ultimo fotogramma di una parata. */
export function highGuardArm(x: number, facing: 1 | -1, arm: Arm): Arm {
  const wrist = arm[2]!;
  const { hand, arm: start } = oneHandGuard(4, x, facing);
  const distance = Math.hypot(wrist[0] - hand[0], wrist[1] - hand[1]);
  const ease = (u: number) => u * u * (3 - 2 * u);
  const extend = ease(Math.min(1, distance / 18));
  // Finché il polso passa davanti alla spalla, la congiungente fra i due
  // è troppo corta per determinare il lato della piega del gomito.
  const forward = (wrist[0] - x) * facing;
  const free = ease(Math.min(1, Math.max(0, (forward - 6.5) / 7.5, (distance - 14) / 5)));
  const low = blend(start[1], [x + 3 * facing, 116.5], extend);
  return [blend(start[0], arm[0], extend), blend(low, arm[1], free), wrist];
}
