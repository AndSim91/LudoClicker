import { LIGHT_LENGTH } from "./athleteEquipment";
import { poseArms, type MotionForm } from "./athleteMotion";
import type { Arm, FigurePose, Point } from "./athleteShape";
import { raiseBlade } from "./raiseBlade";

interface SalutePose {
  target: Point;
  aim: number;
  carryAngle: number;
  gather: number;
  guardHeight: number;
  present: number;
  crossing: number;
  swing: number;
  stance: number;
  bow: number;
}

/** Alzata a una mano. Il bersaglio è relativo ai piedi, gli angoli alla
 * verticale. A lama intera si ricava la presa a ritroso dall'incrocio. */
export function salute(form: MotionForm, { target, aim, carryAngle, gather, guardHeight, present, crossing, swing, stance, bow }: SalutePose) {
  const free: Arm = [
    [-5.5, 107], [-10 + 2.2 * swing, 116], [-9 + 5.2 * swing - 2 * gather, 125.5 - swing * swing],
  ];
  const carry = raiseBlade(form, -7 - 6 * swing, 26 + 3 * swing, carryAngle, free, "single");
  // Tre guardie raccordate fra loro: fianco, cintura e spalla.
  const guard = guardHeight < 0 ? [8, 120.5] : [19.3, 104.7];
  const height = Math.abs(guardHeight);
  const gx = 11.8 + (guard[0] - 11.8) * height;
  const gy = 116.7 + (guard[1] - 116.7) * height;
  const guardX = carry.hand[0] + (gx - carry.hand[0]) * gather;
  const guardY = carry.hand[1] + (gy - carry.hand[1]) * gather;

  const rad = aim * Math.PI / 180;
  const reach = LIGHT_LENGTH.long - crossing;
  const mix = (from: number, to: number) => from + (to - from) * present;
  const hand: Point = [
    mix(guardX, target[0] - reach * Math.sin(rad)),
    mix(guardY, 150 + target[1] + reach * Math.cos(rad)),
  ];
  const angle = mix(carryAngle, aim);
  const arms = poseArms(0, 1, form, hand, [target[0], 150 + target[1]], false);
  arms.push(free);
  const pose: FigurePose = { arms, stance, head: [1.6 + bow - 1.6 * gather, 96 + 1.5 * bow - .6 * gather] };
  return { pose, hand, angle };
}
