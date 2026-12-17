import { FORM_MOTION, poseArms } from "./athleteMotion";
import type { Point } from "./athleteShape";
import { LIGHT_LENGTH } from "./athleteEquipment";

type Reach = {
  /** Frazioni fra guardia e massima estensione, indipendenti fra loro. */
  arm: number;
  weight: number;
  step: number;
  lift?: number;
  parry?: number;
  angle: number;
};

// La gamba si piega in avanti. Il ginocchio è l'intersezione dei due
// archi di raggio costante centrati sull'anca e sulla caviglia.
function leg(hip: Point, foot: Point) {
  const dx = foot[0] - hip[0], dy = foot[1] - hip[1];
  const distance = Math.hypot(dx, dy);
  const bend = Math.sqrt(Math.max(0, 11.45 ** 2 - (distance / 2) ** 2)) / distance;
  const knee: Point = [hip[0] + dx / 2 + bend * dy, hip[1] + dy / 2 - bend * dx];
  return { hip, knee, foot };
}

/** Semiaffondo locale verso destra. Chi disegna può specchiare tutta la posa.
 * La mano precede il passo, il bacino scende e il tallone arretrato resta giù. */
export function halfLunge({ arm, weight, step, lift = 0, parry = 0, angle }: Reach) {
  const { stance, wrist, arm: length } = FORM_MOTION[2];
  const pelvis: Point = [9.5 * weight, 128 + 4.2 * weight];
  const lean = 7 * weight;
  const rad = lean * Math.PI / 180;
  const world = ([x, y]: Point): Point => [
    pelvis[0] + x * Math.cos(rad) - (y - 128) * Math.sin(rad),
    pelvis[1] + x * Math.sin(rad) + (y - 128) * Math.cos(rad),
  ];
  const hand: Point = [wrist[0] + (5.5 + 2 * length - wrist[0]) * arm - 3 * parry, wrist[1] - 5 * arm - 12 * parry];
  const [shoulder, elbow] = poseArms(0, 1, 2, hand, hand, false)[0];
  const grip = world(hand);
  const tip: Point = [
    grip[0] + LIGHT_LENGTH.long * Math.sin(angle * Math.PI / 180),
    grip[1] - LIGHT_LENGTH.long * Math.cos(angle * Math.PI / 180),
  ];
  return {
    pelvis, lean, angle, tip, grip, shoulder: world(shoulder), elbow: world(elbow),
    balance: 25 + 49 * weight + 9 * arm,
    rear: leg([pelvis[0] - 4, pelvis[1]], [-stance, 149]),
    front: leg([pelvis[0] + 4, pelvis[1]], [stance + 12 * step, 149 - lift]),
  };
}
