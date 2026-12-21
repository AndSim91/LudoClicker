import { STUDENT_BLADES } from "../../content/athleteLooks";
import type { FormBranch } from "../../game/types";
import { GYM_SABER_COLORS, type GymRarity } from "../../content/gymStages";
import type { AthleteUniform } from "./athleteUniform";

export const WHITE_BLADE = "#f7fcff";

/** La precedenza è della divisa. Anche un leggendario prima di Y ha la luce blu. */
export function trainingBlade(uniform: AthleteUniform, rarity: GymRarity, id: string): string {
  if (uniform === "novice" || uniform === "initiate") return GYM_SABER_COLORS.common;
  if (rarity === "legendary" || rarity === "secret-legendary") return GYM_SABER_COLORS[rarity];
  // Indipendente dal colore della tunica, stabile durante scambi e cambi di turno.
  let seed = 0;
  for (const char of id) seed = (Math.imul(seed, 16777619) ^ char.charCodeAt(0)) >>> 0;
  return STUDENT_BLADES[seed % STUDENT_BLADES.length];
}

// Dal centro della presa alla punta, in unità della palestra. Sul bastone
// la misura vale per ciascuna estremità. La luce inizia oltre l'elsa.
export const LIGHT_LENGTH = { long: 40, dual: 27, staff: 32 } as const;
export const HILT_FRONT = { long: 4.5, dual: 4.5, staff: 8 } as const;
export const LIGHT_WIDTH = { halo: 7.5, color: 3.7, core: 1.55, rainbowCore: 2.45 } as const;
export const LONG_HAND_OFFSET = 5.4;
export const STAFF_HAND_OFFSET = 3.35;
export const HILT_REAR = { ...HILT_FRONT, long: LONG_HAND_OFFSET + 4 } as const;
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
