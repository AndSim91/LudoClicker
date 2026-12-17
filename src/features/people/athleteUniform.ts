import type { FormId, TrainingCourseId } from "../../game/types";

// I colori delle sottotuniche del saluto sul porto. La lama ha una palette indipendente.
export const TUNICS = ["#32b87c", "#ef4545", "#ffda37", "#ff892b", "#45cdff"] as const;
export type AthleteUniform = "novice" | "initiate" | typeof TUNICS[number];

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

export function athleteUniform(forms: readonly FormId[], id: string, course?: TrainingCourseId): AthleteUniform {
  const rank = athleteRank(forms, course);
  if (rank !== "academic") return rank;
  // Colore stabile anche rivedendo la finale. Nessuna estrazione dalla partita.
  let index = 0;
  for (const char of id) index = (index * 31 + char.charCodeAt(0)) % TUNICS.length;
  return TUNICS[index];
}
