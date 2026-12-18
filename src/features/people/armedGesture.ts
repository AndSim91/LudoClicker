import type { gesturePose } from "./athleteGestures";
import { athletePose, type FigurePose, type Point } from "./athleteShape";
import { LIGHT_LENGTH, specialty } from "./athleteEquipment";
import type { AthleteProfile } from "./athleteMotion";

export type GestureFrame = ReturnType<typeof gesturePose> & { step: number; strength: number; jump: number };

/** La punta segue il bersaglio del gesto. Con una lama più corta si avvicina
 * l'atleta e si adegua l'altezza del polso, senza allungare la lama. */
export function armedGesture(frame: GestureFrame, profile: AthleteProfile, alternate: boolean) {
  const { hand, tip, tilt, dip, strength } = frame;
  const special = specialty(profile.branch);
  const kind = special ?? "long";
  const dx = tip.x - hand.x;
  const dy = tip.y - hand.y;
  const ratio = Math.min(1, LIGHT_LENGTH[kind] / (Math.hypot(dx, dy) || 1));
  const advance = dx * (1 - ratio);
  const wrist: Point = [hand.x, hand.y + dy * (1 - ratio)];
  const target = { x: tip.x - advance, y: tip.y };
  const attack = athletePose(0, 1, "attack", { form: profile.form, special, hand: wrist, tip: target });
  const arms = attack.arms;
  if (kind === "dual") {
    const guard: Point = [-13, 118 - 8 * strength];
    arms.push([[-5.5, 107], [-11, 115], guard]);
    if (alternate) arms.reverse();
  }
  const shape: FigurePose = {
    ...attack,
    head: [tilt * 0.36, 96 + dip * 0.36],
    stance: 9 + strength * 7,
  };
  return { shape, kind, advance, ratio, blade: attack.blade, target } as const;
}
