import type { FormId, GameState } from "../../game/types";
import { getFormLogo } from "../../content/formLogos";
import { getInstructorPendingReleaseIds } from "../../game/collaboratorManagement";

// Come per l'assegnazione delle lezioni, conta la qualifica degli istruttori
// in servizio. Essere occupati per una lezione non fa sparire lo stendardo.
export function gymFormLogos(state: GameState): string[] {
  if (state.school.activeMembers < 1_000) return [];
  const leaving = getInstructorPendingReleaseIds(state);
  const forms = new Set<FormId>();
  for (const instructor of state.collaborators) {
    if (instructor.assignment !== "instructor" || leaving.has(instructor.id)) continue;
    for (const id of instructor.instructorForms) {
      if (id.startsWith("form-") && instructor.forms.includes(id)) {
        // Le tre specialità delle Forme 3, 4 e 5 condividono lo stesso simbolo.
        forms.add(id);
      }
    }
  }
  return [...new Set([...forms].sort().map((id) => getFormLogo(id).assetPath))];
}

export const sameLogos = (a: string[], b: string[]) =>
  a.length === b.length && a.every((logo, i) => logo === b[i]);
