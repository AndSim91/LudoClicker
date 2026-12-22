import { LIGHT_LENGTH } from "./athleteEquipment";
import { FORM_MOTION, type MotionForm } from "./athleteMotion";
import type { Point } from "./athleteShape";
import { blend, longGrip, mix, rad, turn, type SwordPose } from "./longSwordPose";

// Si conserva la piega del gomito senza staccare né il polso né la spalla.
function elbow(shoulder: Point, goal: Point, wrist: Point) {
  const radius = 14.85;
  const distance = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const limit = (origin: Point) => blend(origin, goal, Math.min(1, radius / (distance(goal, origin) || 1)));
  const atHand = limit(wrist);
  if (distance(atHand, shoulder) <= radius) return atHand;
  const atShoulder = limit(shoulder);
  if (distance(atShoulder, wrist) <= radius) return atShoulder;
  const [x, y] = blend(shoulder, wrist, .5);
  const d = distance(shoulder, wrist);
  const scale = Math.sqrt(Math.max(0, radius ** 2 - d * d / 4)) / (d || 1);
  const dx = (shoulder[1] - wrist[1]) * scale, dy = (wrist[0] - shoulder[0]) * scale;
  const a: Point = [x + dx, y + dy], b: Point = [x - dx, y - dy];
  return distance(a, goal) < distance(b, goal) ? a : b;
}

/** Guardia derivata: presa accanto al viso, gomito posteriore aperto.
 * Il tempo muove solo respiro e peso. La scena sceglie separatamente il colpo. */
export function derivedGuard(t = 0, exit?: { hand: Point; tip: Point; weight: number; form: MotionForm }): SwordPose {
  const { guard, stance } = FORM_MOTION[3];
  const phase = t / guard.ms * 2 * Math.PI;
  const breath = Math.sin(phase), weight = Math.sin(phase - .65);
  const k = exit?.weight ?? 0;
  const rest = 1.6 + weight * .85;
  const lean = rest * (1 - k);
  const initial = turn([-2.25 + weight * .52, 98.3 - breath * .52], [0, 127], rest);
  const hand = exit ? blend(initial, exit.hand, k) : initial;
  let angle = 135 + guard.angle * breath;
  let extent: number = LIGHT_LENGTH.long;
  if (exit) {
    const dx = exit.tip[0] - exit.hand[0], dy = exit.tip[1] - exit.hand[1];
    angle = mix(angle, Math.atan2(dx, -dy) / rad, k);
    extent = mix(extent, Math.hypot(dx, dy), k);
    hand[1] = Math.min(hand[1], 148 + extent * Math.cos(angle * rad));
  }
  const { arms, blade, tip } = longGrip(exit?.form ?? 3, true, hand, angle, extent, 0, lean);
  const front = blend([6.8, 107], arms[0][0], k), rear = blend([-5.4, 105.6], arms[1][0], k);
  const below: Point = [-1.7 + weight * .31, 113.1 - .41 * breath];
  const outside = blend([-18.5, 98.1], [-19, 98], .16 * weight);
  outside[1] -= .47 * breath;
  return {
    hand, angle, lean, extent, travel: 0, tip,
    feet: side => ({ hip: side * 3, shift: 0, lift: 0, kneeOffset: .4 * weight }),
    shape: {
      head: blend([1.15 + .22 * weight, 96 - .35 * breath], [0, 96], k),
      headMotion: { tilt: -2.2 * (1 - k) - lean * .55, turn: 0 },
      arms: [
        [front, elbow(front, blend(below, arms[0][1], k), arms[0][2]!), arms[0][2]],
        [rear, elbow(rear, blend(outside, arms[1][1], k), arms[1][2]!), arms[1][2]],
      ],
      joined: true, frontal: true, stance: mix(stance + 1.8, FORM_MOTION[exit?.form ?? 3].stance, k), blade,
    },
  };
}
