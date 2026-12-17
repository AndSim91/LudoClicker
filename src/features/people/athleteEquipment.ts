import type { FormBranch } from "../../game/types";

// Una sola scala, in unità della palestra, per le luci e i punti di contatto.
export const LIGHT_LENGTH = { long: 40, dual: 27, staff: 32 } as const;
export const STAFF_HAND_OFFSET = 3.35;
export type SceneWeapon = keyof typeof LIGHT_LENGTH;
export type Specialty = Exclude<SceneWeapon, "long">;

export const BRANCH_WEAPON: Record<FormBranch, SceneWeapon> = {
  "Spada Lunga": "long",
  Staffa: "staff",
  "Doppia spada corta": "dual",
};

export function specialty(branch?: FormBranch): Specialty | undefined {
  const kind = branch && BRANCH_WEAPON[branch];
  return kind === "long" ? undefined : kind;
}
