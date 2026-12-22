import { poseArms } from "./athleteMotion";
import type { Arm, Point } from "./athleteShape";
import { rad, turn } from "./longSwordPose";
import { oneHandGuard } from "./oneHandGuard";

// Il busto ruota sul bacino. L'elsa avanza con le spalle senza cambiare
// l'inclinazione della lama della Forma 5. Nel colpo vale la linea di gara.
export const FORWARD_LEAN = 15;

export function forwardGuard(x: number, facing: 1 | -1, weight = 1, line?: { hand: Point; tip: Point }) {
  const lean = FORWARD_LEAN * facing * weight;
  const hip: Point = [x, 128];
  const project = (point: Point) => turn(point, hip, lean);
  const { hand, tip } = line ?? oneHandGuard(5, x + 21 * Math.sin(lean * rad), facing);
  const local = poseArms(x, facing, 7, turn(hand, hip, -lean), turn(tip, hip, -lean), true);
  const arms = local.map(([s, e, w], i): Arm => [project(s), project(e), i ? project(w!) : hand]);
  return { lean, head: project([x, 96]), arms, hand, tip };
}
