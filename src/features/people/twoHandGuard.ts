import { LIGHT_LENGTH } from "./athleteEquipment";
import { poseArms } from "./athleteMotion";
import type { Point } from "./athleteShape";
import { endpoint } from "./longSwordPose";
import { oneHandGuard } from "./oneHandGuard";

// L'elsa attraversa la linea della cintura (y=120). Anche al massimo
// dell'oscillazione la punta resta sopra il pavimento (y=150).
function waistGuard(x: number, facing: 1 | -1) {
  const hand: Point = [x + 12.5 * facing, 121.5];
  const angle = 125 * facing;
  return { hand, angle, tip: endpoint(hand, angle, LIGHT_LENGTH.long) };
}

/** La Forma 7 riprende la linea della 5 senza spostare né l'elsa né il busto. */
export function twoHandGuard(form: 6 | 7, x = 0, facing: 1 | -1 = 1) {
  const { hand, tip, angle } = form === 6 ? waistGuard(x, facing) : oneHandGuard(5, x, facing);
  return { hand, tip, angle, arms: poseArms(x, facing, form, hand, tip, true) };
}
