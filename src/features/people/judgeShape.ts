/**
 * The stick judge of the game, as athleteShape.ts is the athlete: one place for
 * the figure, so every scene with judges (the gym, later the finals) draws the
 * same person. Units of the gym: feet at y 150; x is where the judge stands (or
 * where the chair is), f the side the judge faces (1 = right).
 */
export type JudgePose = "standing" | "seated";
export type JudgeKind = "phone" | "shirt";

export interface JudgeShape {
  pose: JudgePose;
  x: number;
  facing: 1 | -1;
  head: [number, number];
  /** Arms that never move (the phone arm, the far arm). */
  arms: string;
  /** The arm that raises the card, at rest. */
  cardArm: string;
  /** The Servizio phone in hand. */
  phone?: [number, number];
  /** While reading: the finger that taps the screen (animated on its own). */
  tapArm?: string;
  /** While reading: where the head goes when the judge looks up at the Arena. */
  headUp?: [number, number];
  /** Where the card arm starts. */
  shoulder: [number, number];
}

/** The judge's chair: it stays at the Arena's edge when the judge gets up. */
export const judgeChair = (x: number, f: 1 | -1) =>
  `M${x - 12 * f} 136 H${x + 6 * f} M${x - 11 * f} 136 V115 M${x - 10 * f} 136 V150 M${x + 4 * f} 136 V150`;

/**
 * `reading` (13/10, concept S2 «Guarda e annota»): right after a point the Style
 * judge holds Servizio at the chest with one hand and taps it with the other,
 * head bowed; halfway through he looks up at the Arena (`headUp`), then writes
 * again. Only the phone judge has it; the holding arm is in `arms`, the tapping
 * one in `tapArm`, so `cardArm` is empty.
 */
export function judgeShape(kind: JudgeKind, pose: JudgePose, x: number, f: 1 | -1, reading = false): JudgeShape {
  const seated = pose === "seated";
  const hx = seated ? x - 3 * f : x;
  const hy = seated ? 106 : 100;
  const left = hx - 9 * f;
  const right = hx + 9 * f;
  const sleeveY = hy + 15;
  const base = {
    x, pose, facing: f,
    head: [hx, hy] as [number, number],
    shoulder: [right, sleeveY] as [number, number],
  };
  if (reading && kind === "phone") {
    const phoneX = hx + (seated ? 12 : 11) * f;
    const phoneY = seated ? 115 : 110;
    return {
      ...base,
      head: [hx + (seated ? 2.5 : 2) * f, hy + 3.5],
      headUp: base.head,
      arms: `M${right} ${sleeveY}L${hx + 11 * f} ${hy + 21}L${phoneX} ${phoneY + 9}`,
      tapArm: `M${left} ${sleeveY}L${hx - 4 * f} ${hy + 21}L${phoneX - 2 * f} ${phoneY + 5}`,
      phone: [phoneX - 3, phoneY],
      cardArm: "",
    };
  }
  const phone = kind === "phone";
  return {
    ...base,
    arms: phone
      ? `M${left} ${sleeveY}L${hx - 12 * f} ${hy + 21}L${hx - 5 * f} ${hy + 24}`
      : `M${left} ${sleeveY}L${hx - 11 * f} ${hy + 24}`,
    cardArm: `M${right} ${sleeveY}L${hx + 11 * f} ${hy + 24}`,
    phone: phone ? [hx - 8 * f - 3, hy + 17] : undefined,
  };
}
