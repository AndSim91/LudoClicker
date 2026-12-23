import { mapPersonTrainings } from "./trainingSlots";
import { hasPendingInstructorQualification } from "../content/forms";
import { getInstructorSelfTrainingTier } from "../content/upgrades";
import { hasOrdinaryInstructorForForm } from "./selectors";
import { startFormTraining } from "./trainingFlow";
import type { FormId, GameState } from "./types";

/**
 * The Forms an Istruttore takes on alone with «Istruttori in e-Learning», in
 * path order: L1 Forma 1, L2 Forma 2, L3 Corso Y. Never beyond Corso Y.
 * Never Corso X: its title comes from Forma 1 + Forma 2.
 */
export function getELearningForms(tier: number): FormId[] {
  const forms: FormId[] = [];
  if (tier >= 1) forms.push("form-1");
  // Corso X has no instructor course: Forma 1 + Forma 2 bring its title.
  if (tier >= 2) forms.push("form-2");
  if (tier >= 3) forms.push("course-y");
  return forms;
}

/**
 * The first qualification for each Form must come from the Centro didattico.
 * Once a colleague can teach it, e-Learning uses the same «Abilita» or
 * «Impara e abilita» route, with the e-Learning exam rules.
 */
export function startELearningInstructorCourses(state: GameState, now: number): GameState {
  const tier = getInstructorSelfTrainingTier(state.upgrades);
  // The «Insegnamento automatico» switch stops e-Learning too (15/10/2026: it kept spending).
  if (tier === 0 || !state.unlocks.forms || !state.automation.autoTeachingEnabled) return state;
  const forms = getELearningForms(tier);
  const covered = new Set(forms.filter((formId) => hasOrdinaryInstructorForForm(state, formId)));
  if (!covered.size) return state;
  const leaving = state.collaboratorManagement.automaticPendingMoves ?? {};
  // ponytail: retried every tick for each Istruttore with a course left; fine while they are few.
  return state.collaborators
    .filter((collaborator) =>
      collaborator.assignment === "instructor" &&
      !(collaborator.id in leaving)
    )
    .reduce((current, collaborator) => {
      const next = forms.find((formId) => !collaborator.instructorForms.includes(formId));
      if (!next || !covered.has(next) || hasPendingInstructorQualification(collaborator, next)) return current;
      // «Abilita» uses the Corso Istruttori slot, «Impara e abilita» the allievo one.
      if (collaborator.forms.includes(next) ? collaborator.instructorCourse : collaborator.training) {
        return current;
      }
      const started = startFormTraining(current, collaborator.id, next, now, "standard", true);
      // Marked so the exam knows: self-taught or e-Learning Istruttore phases take the malus.
      if (started === current) return current;
      const before = current.collaborators.find((candidate) => candidate.id === collaborator.id);
      // The slot that just got a course (allievo or Corso Istruttori) is the e-Learning one.
      return {
        ...started,
        collaborators: started.collaborators.map((candidate) =>
          candidate.id === collaborator.id
            ? mapPersonTrainings(candidate, (training, slot) =>
                before?.[slot] ? training : { ...training, eLearning: true }
              )
            : candidate
        ),
      };
    }, state);
}
