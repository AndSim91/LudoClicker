import { hasPendingInstructorQualification } from "../content/forms";
import { getCollaboratorMasteryLevel } from "../content/mastery";
import { isCourseXUnlocked } from "../content/upgrades";
import { getAthleteTournamentStats } from "./athleteStats";
import { getInstructorPendingReleaseIds } from "./collaboratorManagement";
import { getFormBonusMultiplier } from "./reputation";
import { getContactsById } from "./runtimeIndexes";
import type { Collaborator, FormId, GameState } from "./types";

export type QuickTrainingKind = "instructor" | "technician";

/** A parità di copertura, l'ordine scelto da Andrea. */
export const QUICK_TRAINING_FORM_ORDER: readonly FormId[] = [
  "form-1", "form-2", "course-x", "course-y",
  "form-3-long", "form-3-staff", "form-3-double",
  "form-4-long", "form-4-staff", "form-4-double",
  "form-5-long", "form-5-staff", "form-5-double",
  "form-6", "form-7",
];

/** Chi copre già la Forma, contando anche chi ci sta arrivando (così due clic non finiscono sulla stessa). */
export function covers(collaborator: Collaborator, formId: FormId, kind: QuickTrainingKind): boolean {
  if (kind === "instructor") {
    // «Impara e abilita» conta già da allievo. Un corso per soli atleti non dà l'attestato.
    return collaborator.instructorForms.includes(formId) ||
      hasPendingInstructorQualification(collaborator, formId);
  }
  return (collaborator.technicianForms ?? []).includes(formId) ||
    collaborator.technicianCourseReservation?.formId === formId ||
    collaborator.technicianCourse?.formId === formId;
}

/**
 * Copertura didattica: per ogni Forma quanti Istruttori (o Tecnici) ci sono,
 * contando anche chi ha il corso in corso o il Corso Tecnici SIS prenotato.
 * È lo stesso conto con cui l'Ufficio formazione sceglie la Forma.
 */
export function countTeacherCoverage(
  collaborators: readonly Collaborator[],
  kind: QuickTrainingKind,
): Map<FormId, number> {
  const counts = new Map<FormId, number>();
  for (const formId of QUICK_TRAINING_FORM_ORDER) {
    const count = collaborators.filter((collaborator) => covers(collaborator, formId, kind)).length;
    if (count > 0) counts.set(formId, count);
  }
  return counts;
}

// Il prossimo corso e i due pulsanti Max condividono la stessa graduatoria.
const rankings = new WeakMap<GameState, readonly Collaborator[]>();

export function getTrainingInstructors(state: GameState): readonly Collaborator[] {
  const leaving = getInstructorPendingReleaseIds(state);
  return state.collaborators.filter(
    (collaborator) => collaborator.assignment === "instructor" && !leaving.has(collaborator.id),
  );
}

/** Instructors who can take a course, best first: Maestria da Istruttore, then Stile. */
export function rankTrainingInstructors(state: GameState): readonly Collaborator[] {
  const cached = rankings.get(state);
  if (cached) return cached;
  const instructors = getTrainingInstructors(state);
  const contacts = getContactsById(state.contacts);
  const courseX = isCourseXUnlocked(state.upgrades);
  const formBonus = getFormBonusMultiplier(state);
  const style = (collaborator: Collaborator) => {
    const contact = contacts.get(collaborator.contactId);
    return contact
      ? getAthleteTournamentStats(
          contact,
          collaborator.forms,
          courseX,
          collaborator,
          formBonus,
        ).style
      : 0;
  };
  const ranked = instructors
    .map((collaborator) => ({
      collaborator,
      level: getCollaboratorMasteryLevel(collaborator.mastery?.instructor),
      style: style(collaborator),
    }))
    .sort((a, b) => b.level - a.level || b.style - a.style ||
      a.collaborator.joinedAt - b.collaborator.joinedAt ||
      a.collaborator.id.localeCompare(b.collaborator.id))
    .map((entry) => entry.collaborator);
  rankings.set(state, ranked);
  return ranked;
}
