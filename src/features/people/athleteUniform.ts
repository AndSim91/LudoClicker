import type { GymRarity } from "../../content/gymStages";
import type { FormId, TrainingCourseId } from "../../game/types";

const RED = "#ef4545";
const YELLOW = "#ffda37";
export const TUNICS = ["#32b87c", RED, YELLOW, "#ff892b", "#45cdff"] as const;
// Varianti di scena, escluse dal sorteggio degli Accademici.
export const SALUTE_BLACK = "#0f1015";
export const CELESTIAL_CREAM = "#fff2d6";
export type AthleteUniform = "novice" | "initiate" | typeof TUNICS[number] | typeof SALUTE_BLACK | typeof CELESTIAL_CREAM;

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
  let index = 0;
  for (const char of id) index = (index * 31 + char.charCodeAt(0)) % TUNICS.length;
  return TUNICS[index];
}
