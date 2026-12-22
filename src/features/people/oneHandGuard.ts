import { LIGHT_LENGTH } from "./athleteEquipment";
import { GUARD_HAND, poseArms } from "./athleteMotion";
import type { Arm, Point } from "./athleteShape";
import { derivedGuard } from "./derivedGuard";
import { blend, endpoint, turn } from "./longSwordPose";

// La Forma 4 conserva polso, gomito e diagonale della 3A. Il braccio
// posteriore resta libero. Le coordinate includono la piega del busto.
function highGuard() {
  const { hand, tip, angle, lean, shape } = derivedGuard();
  const project = (point: Point) => turn(point, [0, 127], lean);
  const [shoulder, elbow] = shape.arms[0];
  return { hand, tip, angle, shoulder: project(shoulder), elbow: project(elbow) };
}

// La mano della Forma 5 resta alla quota della guardia normale. Gli angoli
// della spada partono dalla verticale, quindi 82° lascia la punta 8° sopra l'elsa.
function lowGuard() {
  const hand = GUARD_HAND;
  const angle = 82;
  const tip = endpoint(hand, angle, LIGHT_LENGTH.long);
  const [[shoulder, elbow]] = poseArms(0, 1, 5, hand, tip, false);
  return { hand, tip, angle, shoulder, elbow };
}

const guards = { 4: highGuard(), 5: lowGuard() };

export function oneHandGuard(form: 4 | 5, x = 0, facing: 1 | -1 = 1) {
  const pose = guards[form];
  const place = ([dx, y]: Point): Point => [x + facing * dx, y];
  const hand = place(pose.hand);
  const arm: Arm = [place(pose.shoulder), place(pose.elbow), hand];
  return { hand, tip: place(pose.tip), angle: pose.angle * facing, arm };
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
