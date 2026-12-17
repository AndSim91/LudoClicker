import { LIGHT_LENGTH } from "./athleteEquipment";
import { FORM_MOTION, joinedHands, leadingShoulder, poseArms, type MotionForm } from "./athleteMotion";
import type { Arm, Point } from "./athleteShape";

const RAD = Math.PI / 180;

/** Alzata di spada lunga. Angoli in gradi: braccio dalla verticale in giù,
 * avambraccio dall'orizzontale, lama dalla verticale in su. La scena decide
 * il ritmo. Il motore mantiene lunghezze e seconda mano sulla stessa elsa. */
export function raiseBlade(form: MotionForm, upper: number, forearm: number, angle: number, free: Arm, grip: "form" | "single" = "form") {
  const joined = grip === "form" && joinedHands(form, false);
  const length = FORM_MOTION[form].arm;
  const [x, y] = leadingShoulder(0, 1, joined);
  const hand: Point = [
    x + length * (Math.sin(upper * RAD) + Math.cos(forearm * RAD)),
    y + length * (Math.cos(upper * RAD) + Math.sin(forearm * RAD)),
  ];
  const tip: Point = [
    hand[0] + LIGHT_LENGTH.long * Math.sin(angle * RAD),
    hand[1] - LIGHT_LENGTH.long * Math.cos(angle * RAD),
  ];
  const arms = poseArms(0, 1, form, hand, tip, joined);
  if (!joined) arms.push(free);
  return { arms, joined, hand, tip, angle };
}
