import { STARTING_TUNICS, TUNICS, type Tunic } from "../../content/athleteLooks";
import type { GymRarity } from "../../content/gymStages";
import type { FormId, TrainingCourseId } from "../../game/types";

export { TUNICS };
const [, RED, YELLOW] = TUNICS;
// Varianti di scena, escluse dal sorteggio degli Accademici.
export const SALUTE_BLACK = "#0f1015";
export const CELESTIAL_CREAM = "#fff2d6";
export type AthleteUniform = "novice" | "initiate" | Tunic | typeof SALUTE_BLACK | typeof CELESTIAL_CREAM;

export function subtunicColor(uniform: AthleteUniform) {
  if (uniform === "novice") return undefined;
  return uniform === "initiate" ? "#a08e80" : uniform;
}

export function athleteRank(forms: readonly FormId[], course?: TrainingCourseId) {
  // Le Forme sono già conseguite. Durante Y si è ancora Iniziati, superato Y si è Accademici.
  const advanced = (form: TrainingCourseId) => form.startsWith("form-") && form !== "form-1" && form !== "form-2";
  if (forms.includes("course-y") || forms.some(advanced) || (course && advanced(course))) {
    return "academic";
  }
  if (course === "course-x" || course === "form-2" || course === "course-y" ||
      forms.includes("course-x") || forms.includes("form-2")) return "initiate";
  return "novice";
}

export function athleteUniform(forms: readonly FormId[], id: string, course?: TrainingCourseId, rarity?: GymRarity): AthleteUniform {
  const rank = athleteRank(forms, course);
  if (rank !== "academic") return rank;
  if (rarity === "secret-legendary") return RED;
  if (rarity === "legendary") return YELLOW;
  // Colore stabile anche rivedendo la finale. Nessuna estrazione dalla partita.
  const palette = rarity ? STARTING_TUNICS : TUNICS;
  let index = 0;
  for (const char of id) index = (index * 31 + char.charCodeAt(0)) % palette.length;
  return palette[index];
}
