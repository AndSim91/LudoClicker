import { LIGHT_LENGTH } from "./athleteEquipment";
import { FORM_MOTION, GUARD_HAND, type MotionForm } from "./athleteMotion";
import { athletePose, type Point } from "./athleteShape";
import { blend, endpoint, longGrip, mix, rad, type SwordPose } from "./longSwordPose";
import { ease, pulse } from "./sceneMotion";
import type { Footwork } from "./WalkingTrousers";

const length = LIGHT_LENGTH.long;
// Nella chiusura della Settima la presa scende verso la cintura, la punta resta sul braccio.
export const ARM_CUT_HAND: Point = [13, 122];

const openings: Partial<Record<MotionForm, { hand: Point; angle: number }>> = {};
function opening(form: MotionForm) {
  const cached = openings[form];
  if (cached) return cached;
  const [x, y, tx, ty] = athletePose(0, 1, "guard", { form }).blade;
  const guard = { hand: [x, y] as Point, angle: Math.atan2(tx - x, y - ty) / rad };
  openings[form] = guard;
  return guard;
}

/** Settima. Le mani salgono insieme, passano oltre la nuca e tornano
 * davanti al viso. Solo a giro concluso parte la diagonale sul braccio. */
export function backRin(form: MotionForm, t: number, targetY: number, feet: Footwork): SwordPose {
  const start = opening(form);
  const rise = ease(.04, .31, t);
  const behind = pulse(.17, .41, .55, .78, t);
  const cut = ease(.71, 1, t);
  const hand = blend(blend(blend(start.hand, [14, 86], rise), [-9, 90], behind), ARM_CUT_HAND, cut);
  const contact = 90 + Math.asin((targetY - ARM_CUT_HAND[1]) / length) / rad;
  const angle = mix(start.angle, 10, ease(0, .14, t)) + 360 * ease(.08, .83, t)
    + (contact - 10) * ease(.76, 1, t);
  const lean = 6 * behind - 3 * rise * (1 - cut);
  const { arms, blade, tip } = longGrip(1, true, hand, angle, length, 0, lean);
  // Le spalle ruotano con la presa. I gomiti si aprono ai lati della testa.
  const up = rise * (1 - cut);
  for (const [i, arm] of arms.entries()) {
    const wrist = arm[2]!;
    arm[0] = blend(arm[0], [i ? -4 : 4, 103.5], up);
    const mid = blend(arm[0], wrist, .5);
    arm[1] = blend(arm[1], [mid[0] + (i ? -6 : 6), mid[1] + 1.8], up);
  }
  return {
    hand, tip, angle, lean, extent: length, travel: 0, feet, behind: t > .24 && t < .69,
    shape: {
      head: [1.8 * behind, 96 + 2.4 * up], headMotion: { tilt: 5 * behind, turn: 0 },
      arms, blade, joined: true, stance: FORM_MOTION[1].stance,
    },
  };
}

/** Ottava. La presa resta davanti al busto. Il rin finisce esattamente
 * all'angolo calcolato dall'incrocio con la luce avversaria. */
export function forwardRin(x: number, dir: 1 | -1, form: MotionForm, t: number, contact: { x: number; y: number }) {
  const start = opening(form);
  const wrist = FORM_MOTION[1].wrist;
  const angle = Math.atan2((contact.x - x) * dir - wrist[0], wrist[1] - contact.y) / rad;
  const rotation = mix(start.angle, 10, ease(0, .18, t)) + (350 + angle) * ease(.06, 1, t);
  const hand = blend(blend(start.hand, GUARD_HAND, ease(0, .18, t)), [19, 105], ease(.08, .45, t));
  const [hx, hy] = blend(hand, [wrist[0], wrist[1]], ease(.69, 1, t));
  const at: Point = [x + dir * hx, hy];
  // Le lame passano su piani diversi durante il giro, poi tornano di profilo.
  const extent = length * (1 - .34 * Math.max(0, -Math.sin(rotation * rad)) ** 2);
  const [tx, ty] = endpoint(at, dir * rotation, extent);
  return { hand: at, tip: { x: tx, y: ty, projected: true } };
}
