import { getCollaboratorMasteryLevel } from "../content/mastery";
import { getFormDefinition } from "../content/forms";
import { isCourseXUnlocked, isQuickTeacherTrainingUnlocked, isSISTechnicianCourseUnlocked } from "../content/upgrades";
import { getAthleteTournamentStats } from "./athleteStats";
import { getFormBonusMultiplier } from "./reputation";
import { getInstructorPendingReleaseIds } from "./collaboratorManagement";
import { bookTechnicianCourse } from "./teacherTrainingFlow";
import { startFormTraining } from "./trainingFlow";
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
function covers(collaborator: Collaborator, formId: FormId, kind: QuickTrainingKind): boolean {
  if (kind === "instructor") {
    // «Impara e abilita» conta già da allievo. Un corso per soli atleti non dà l'attestato.
    const training = collaborator.training;
    return collaborator.instructorForms.includes(formId) ||
      collaborator.instructorCourse?.formId === formId ||
      (training?.formId === formId && training.trainingTrack !== "athlete");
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

/** Può aprire quella Forma: la sa già, oppure è la prossima del suo percorso. */
function canReach(collaborator: Collaborator, formId: FormId, kind: QuickTrainingKind, courseXUnlocked: boolean): boolean {
  if (kind === "technician") {
    return collaborator.instructorForms.includes(formId) && !collaborator.technicianCourseReservation;
  }
  // Already knows it: the Corso Istruttori has its own slot; otherwise the course as allievo.
  if (collaborator.forms.includes(formId)) return !collaborator.instructorCourse;
  if (collaborator.training) return false;
  const definition = getFormDefinition(formId);
  if (!definition) return false;
  if (definition.anyPrerequisite) return definition.anyPrerequisite.some((id) => collaborator.forms.includes(id));
  // Senza Corso X la Forma 2 segue direttamente la Forma 1.
  const prerequisite = definition.prerequisite === "course-x" && !courseXUnlocked ? "form-1" : definition.prerequisite;
  return !prerequisite || collaborator.forms.includes(prerequisite);
}

/**
 * «Ufficio formazione»: un clic avvia un corso Istruttori (o prenota un corso
 * Tecnici SIS) sulla Forma che ha meno Istruttori (o Tecnici), a parità
 * nell'ordine di QUICK_TRAINING_FORM_ORDER. Lo fa chi ha la Maestria da
 * Istruttore più alta, a parità lo Stile più alto. Tutte le regole del corso
 * restano quelle del pulsante del Centro didattico: se nessuno può, non succede nulla.
 */
export function startQuickTeacherTraining(
  state: GameState,
  kind: QuickTrainingKind,
  now: number,
): GameState {
  return pickQuickTeacherTraining(state, kind, now).state;
}

export interface QuickTrainingPreview {
  formId: FormId;
  cost: number;
  affordable: boolean;
  action: "Abilita" | "Impara" | "Prenota";
}

// Solo per mostrare il prezzo a pulsante disabilitato. Mantiene la precisione dei centesimi.
const PREVIEW_FUNDS = 1e9;

/** Cosa farebbe il prossimo clic: Forma e costo. Undefined se nessuno può aprire una Forma. */
export function previewQuickTeacherTraining(
  state: GameState,
  kind: QuickTrainingKind,
  now: number,
): QuickTrainingPreview | undefined {
  // Anche spade in abbondanza: senza, il corso resterebbe «in attesa di spade» e non mostrerebbe il costo.
  const ready: GameState = {
    ...state,
    equipment: { ...state.equipment, totalSwords: state.equipment.totalSwords + 1_000, availableSwords: state.equipment.availableSwords + 1_000 },
  };
  // Il clic può ripiegare su un corso meno costoso. Mostra proprio quello.
  const actual = pickQuickTeacherTraining(ready, kind, now);
  const affordable = Boolean(actual.formId);
  const picked = affordable ? actual : pickQuickTeacherTraining({
    ...ready, debt: undefined, school: { ...state.school, euros: PREVIEW_FUNDS },
  }, kind, now);
  if (!picked.formId) return undefined;
  const funds = affordable ? state.school.euros : PREVIEW_FUNDS;
  const cost = Math.round((funds - picked.state.school.euros) * 100) / 100;
  const training = picked.state.collaborators.find((person) => person.id === picked.personId)?.training;
  const learnsOnly = training?.formId === picked.formId && training.trainingTrack === "athlete";
  return { formId: picked.formId, cost, affordable, action: kind === "technician" ? "Prenota" : learnsOnly ? "Impara" : "Abilita" };
}

/** Instructors who can take a course, best first: Maestria da Istruttore, then Stile. */
export function rankTrainingInstructors(state: GameState): Collaborator[] {
  const leaving = getInstructorPendingReleaseIds(state);
  const instructors = state.collaborators.filter(
    (collaborator) => collaborator.assignment === "instructor" && !leaving.has(collaborator.id),
  );
  const contactIds = new Set(instructors.map((collaborator) => collaborator.contactId));
  const contacts = new Map(
    state.contacts.filter((contact) => contactIds.has(contact.id)).map((contact) => [contact.id, contact]),
  );
  const style = (collaborator: Collaborator) => {
    const contact = contacts.get(collaborator.contactId);
    return contact
      ? getAthleteTournamentStats(
          contact,
          collaborator.forms,
          isCourseXUnlocked(state.upgrades),
          collaborator,
          getFormBonusMultiplier(state),
        ).style
      : 0;
  };
  return instructors
    .map((collaborator) => ({
      collaborator,
      level: getCollaboratorMasteryLevel(collaborator.mastery?.instructor),
      style: style(collaborator),
    }))
    .sort((a, b) => b.level - a.level || b.style - a.style)
    .map((entry) => entry.collaborator);
}

/** Starts the course for one collaborator; the state is unchanged if a rule refuses it. */
export function startTeacherCourse(
  state: GameState,
  collaboratorId: string,
  formId: FormId,
  kind: QuickTrainingKind,
  now: number,
): GameState {
  return kind === "instructor"
    ? startFormTraining(state, collaboratorId, formId, now)
    : bookTechnicianCourse(state, collaboratorId, formId, now);
}

/** Who could take the Istruttori (or Tecnici) course on this Forma, best first (Pianificazione delle Onde). */
export function getTeacherCourseCandidates(
  state: GameState,
  formId: FormId,
  kind: QuickTrainingKind,
): Collaborator[] {
  if (!state.unlocks.forms) return [];
  if (kind === "technician" && !isSISTechnicianCourseUnlocked(state.upgrades)) return [];
  const courseXUnlocked = isCourseXUnlocked(state.upgrades);
  // Corso X has no course of its own: its titles come from Forma 1 + Forma 2.
  if (formId === "course-x") return [];
  return rankTrainingInstructors(state).filter((collaborator) =>
    !covers(collaborator, formId, kind) && canReach(collaborator, formId, kind, courseXUnlocked));
}

function pickQuickTeacherTraining(
  state: GameState,
  kind: QuickTrainingKind,
  now: number,
): { state: GameState; formId?: FormId; personId?: string } {
  const none = { state };
  if (!state.unlocks.forms || !isQuickTeacherTrainingUnlocked(state.upgrades)) return none;
  if (kind === "technician" && !isSISTechnicianCourseUnlocked(state.upgrades)) return none;
  const ranked = rankTrainingInstructors(state);
  const courseXUnlocked = isCourseXUnlocked(state.upgrades);
  const coverage = countTeacherCoverage(ranked, kind);
  const forms = QUICK_TRAINING_FORM_ORDER
    .filter((formId) => formId !== "course-x") // titles from Forma 1 + 2
    .map((formId) => ({ formId, count: coverage.get(formId) ?? 0 }))
    .sort((a, b) => a.count - b.count); // stabile: a parità resta l'ordine di Andrea

  for (const { formId } of forms) {
    for (const collaborator of ranked) {
      if (covers(collaborator, formId, kind) || !canReach(collaborator, formId, kind, courseXUnlocked)) continue;
      const next = startTeacherCourse(state, collaborator.id, formId, kind, now);
      if (next !== state) return { state: next, formId, personId: collaborator.id };
    }
  }
  return none;
}

export interface QuickTrainingBatch {
  state: GameState;
  started: number;
  cost: number;
}

/**
 * «Max» dentro ogni pulsante dell'Ufficio formazione (Andrea, 14/10): avvia tutti i
 * corsi Istruttori (o Tecnici) che i Fondi permettono, uno alla volta con la stessa
 * scelta del pulsante. Ogni corso avviato conta nella copertura, quindi il successivo
 * va sulla Forma più scoperta; se la più scoperta costa troppo, ne prova una più economica.
 */
export function startAllQuickTeacherTrainings(state: GameState, kind: QuickTrainingKind, now: number): QuickTrainingBatch {
  let current = state;
  let started = 0;
  // ponytail: tetto di sicurezza; ogni giro avvia un corso o si ferma.
  for (let guard = 0; guard < 1_000; guard += 1) {
    const next = pickQuickTeacherTraining(current, kind, now).state;
    if (next === current) break;
    current = next;
    started += 1;
  }
  const cost = Math.round((state.school.euros - current.school.euros) * 100) / 100;
  return { state: current, started, cost };
}

/** Il reducer: un corso, oppure tutti quelli possibili («Max»). */
export function runQuickTeacherTraining(state: GameState, kind: QuickTrainingKind, now: number, max = false): GameState {
  return max ? startAllQuickTeacherTrainings(state, kind, now).state : startQuickTeacherTraining(state, kind, now);
}
