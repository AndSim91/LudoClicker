import { LIGHT_LENGTH } from "./athleteEquipment";
import { poseArms } from "./athleteMotion";
import type { Point } from "./athleteShape";
import { endpoint } from "./longSwordPose";

// L'elsa attraversa la linea della cintura (y=120). Anche al massimo
// dell'oscillazione la punta resta sopra il pavimento (y=150).
function waistGuard(x: number, facing: 1 | -1) {
  const hand: Point = [x + 12.5 * facing, 121.5];
  const angle = 125 * facing;
  return { hand, angle, tip: endpoint(hand, angle, LIGHT_LENGTH.long) };
}

export function twoHandGuard(form: 6, x = 0, facing: 1 | -1 = 1) {
  const { hand, tip, angle } = waistGuard(x, facing);
  return { hand, tip, angle, arms: poseArms(x, facing, form, hand, tip, true) };
}
