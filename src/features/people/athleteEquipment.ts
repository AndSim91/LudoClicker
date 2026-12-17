import type { FormBranch } from "../../game/types";

// Dal centro della presa alla punta, in unità della palestra. Sul bastone
// la misura vale per ciascuna estremità. La luce inizia oltre l'elsa.
export const LIGHT_LENGTH = { long: 40, dual: 27, staff: 32 } as const;
export const HILT_FRONT = { long: 4.5, dual: 4.5, staff: 8 } as const;
export const LIGHT_WIDTH = { halo: 7.5, color: 3.7, core: 1.55 } as const;
export const LONG_HAND_OFFSET = 5.4;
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
