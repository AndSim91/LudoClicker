import { getFormTrainingCount, type FormStudent } from "../content/forms";
import {
  areAllFormBranchesUnlocked,
  getAnnualFormTrainingLimit,
  getInstructorStudentBranchCapacity,
  isCourseXUnlocked,
} from "../content/upgrades";
import { getFormTrainingYear } from "./calendar";
import { getAutomaticFormCandidates } from "./formProgression";
import type { FormId, GameState } from "./types";

export function getInstructorCourseDemandByForm(
  state: GameState,
  internalLearners?: ReadonlyMap<FormId, ReadonlySet<FormStudent>>,
): ReadonlyMap<FormId, number> {
  const courseXUnlocked = isCourseXUnlocked(state.upgrades);
  const year = getFormTrainingYear(state.school.currentMonth);
  const limit = getAnnualFormTrainingLimit(state.upgrades);
  const branches = getInstructorStudentBranchCapacity(state.upgrades);
  const unrestrictedFormBranches = areAllFormBranchesUnlocked(state.upgrades);
  const collaboratorContactIds = new Set(
    state.collaborators.map((collaborator) => collaborator.contactId),
  );
  const demandByForm = new Map<FormId, number>();
  const registerPersonDemand = (person: FormStudent, count = 1) => {
    if (person.training || getFormTrainingCount(person, year) >= limit) return;
    // Una persona conta una sola volta per Forma anche se un vecchio salvataggio
    // contiene preferenze di ramo duplicate.
    const requestedForms = new Set(
      getAutomaticFormCandidates(
        person,
        courseXUnlocked,
        unrestrictedFormBranches,
        branches,
      ),
    );
    for (const formId of requestedForms) {
      // I candidati al percorso interno estivo usano i posti del Tecnico.
      // Non devono creare da soli una carenza nella classe ordinaria.
      if (internalLearners?.get(formId)?.has(person)) continue;
      demandByForm.set(formId, (demandByForm.get(formId) ?? 0) + count);
    }
  };

  for (const contact of state.contacts) {
    if (
      contact.status === "enrolled" &&
      !collaboratorContactIds.has(contact.id)
    ) registerPersonDemand(contact);
  }
  for (const collaborator of state.collaborators) {
    registerPersonDemand(collaborator);
  }
  for (const group of state.memberGroups ?? []) {
    registerPersonDemand(group, group.count);
  }
  return demandByForm;
}
