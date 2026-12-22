import { LIGHT_LENGTH } from "./athleteEquipment";
import { bentArm, poseArms } from "./athleteMotion";
import type { Arm, Point } from "./athleteShape";
import { blend, endpoint, rad, turn } from "./longSwordPose";
import { ease } from "./sceneMotion";

// La mano libera precede l'elsa, sopra la lama. Nel raccordo con i colpi
// a due mani raggiunge la seconda presa senza spostare la linea di gara.
export function forwardGuard(x = 0, facing: 1 | -1 = 1, weight = 1, line?: { hand: Point; tip: Point }) {
  const lean = 9 * facing * weight;
  const hip: Point = [x, 128];
  const project = (point: Point) => turn(point, hip, lean);
  const hand: Point = line?.hand ?? [x + 15 * facing, 120];
  const tip = line?.tip ?? endpoint(hand, 125 * facing, LIGHT_LENGTH.long);
  const angle = Math.atan2(tip[0] - hand[0], hand[1] - tip[1]) / rad;
  const [weapon, support] = poseArms(x, facing, 7, turn(hand, hip, -lean), turn(tip, hip, -lean), true);
  // La presa si chiude mentre la lama è ancora bassa.
  const free = ease(.7, 1, weight);
  const wrist = blend(project(support[2]!), [x + 19 * facing, 105], free);
  const arms: Arm[] = [
    [project(weapon[0]), project(weapon[1]), hand],
    bentArm(project(support[0]), wrist, facing, 11),
  ];
  return { hand, tip, angle, arms, joined: free === 0, lean, head: project([x, 96]) };
}
