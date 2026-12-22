import { getCollaboratorMasteryLevel } from "../content/mastery";
import { getFormDefinition, getFormTrainingCount, hasFormPrerequisites, hasOwnInstructorCourse } from "../content/forms";
import { getAnnualFormTrainingLimit, isCourseXUnlocked, isQuickTeacherTrainingUnlocked, isSISTechnicianCourseUnlocked } from "../content/upgrades";
import { getFormTrainingYear } from "./calendar";
import { getContactsById, getInstructorTeachingCounts } from "./runtimeIndexes";
import { createTrainingStartPlan } from "./trainingStartPlan";
import { createAutomaticInstructorSlots } from "./automaticInstructorSlots";
import { selectInstructorCapacity } from "./selectors";
import { getAthleteTournamentStats } from "./athleteStats";
import { getFormBonusMultiplier } from "./reputation";
import { getInstructorPendingReleaseIds } from "./collaboratorManagement";
import { bookTechnicianCourse, getTechnicianBooking } from "./teacherTrainingFlow";
import { roundCurrency } from "./economy";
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
function canReach(collaborator: Collaborator, formId: FormId, kind: QuickTrainingKind): boolean {
  if (kind === "technician") {
    return collaborator.instructorForms.includes(formId) && !collaborator.technicianCourseReservation;
  }
  // Already knows it: the Corso Istruttori has its own slot; otherwise the course as allievo.
  if (collaborator.forms.includes(formId)) return !collaborator.instructorCourse;
  if (collaborator.training) return false;
  const definition = getFormDefinition(formId);
  // L'Ufficio formazione segue sempre il percorso docenti, anche con X sbloccato.
  return Boolean(definition && hasFormPrerequisites(collaborator.forms, definition, false));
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
  return startNextCourse(state, kind, now, createCoursePicker(state, kind)).state;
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
  const pick = createCoursePicker(state, kind);
  const actual = startNextCourse(ready, kind, now, pick);
  const affordable = Boolean(actual.formId);
  const picked = affordable ? actual : startNextCourse({
    ...ready, debt: undefined, school: { ...state.school, euros: PREVIEW_FUNDS },
  }, kind, now, pick);
  if (!picked.formId) return undefined;
  const funds = affordable ? state.school.euros : PREVIEW_FUNDS;
  const cost = Math.round((funds - picked.state.school.euros) * 100) / 100;
  const training = picked.state.collaborators.find((person) => person.id === picked.personId)?.training;
  const learnsOnly = training?.formId === picked.formId && training.trainingTrack === "athlete";
  return { formId: picked.formId, cost, affordable, action: kind === "technician" ? "Prenota" : learnsOnly ? "Impara" : "Abilita" };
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
    .sort((a, b) => b.level - a.level || b.style - a.style)
    .map((entry) => entry.collaborator);
  rankings.set(state, ranked);
  return ranked;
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
  // Corso X has no course of its own: its titles come from Forma 1 + Forma 2.
  if (!hasOwnInstructorCourse(formId)) return [];
  return rankTrainingInstructors(state).filter((collaborator) =>
    !covers(collaborator, formId, kind) && canReach(collaborator, formId, kind));
}

// «Impara» come allievo non aumenta la copertura degli Istruttori.
type TryCourse = (index: number, formId: FormId) => "covered" | "learn" | undefined;
type CoursePicker = (start: TryCourse) => { personId: string; formId: FormId } | undefined;

/**
 * Durante «Max» cambiano fondi, posti e copertura. Nessun corso finisce
 * fra due scelte, quindi Maestria, Stile e ordine dei docenti restano uguali.
 * Ogni scelta viene comunque convalidata sullo stato corrente dal corso reale.
 */
function createCoursePicker(state: GameState, kind: QuickTrainingKind): CoursePicker {
  if (!state.unlocks.forms || !isQuickTeacherTrainingUnlocked(state.upgrades) ||
    (kind === "technician" && !isSISTechnicianCourseUnlocked(state.upgrades))) {
    return () => undefined;
  }

  const ranked = rankTrainingInstructors(state);
  const coverage = countTeacherCoverage(ranked, kind);
  const year = getFormTrainingYear(state.school.currentMonth);
  const limit = getAnnualFormTrainingLimit(state.upgrades);
  const positions = new Map(state.collaborators.map((person, i) => [person.id, i]));
  const forms = QUICK_TRAINING_FORM_ORDER.filter(hasOwnInstructorCourse).map((formId, order) => {
    const candidates: number[] = [];
    for (const person of ranked) {
      if (covers(person, formId, kind)) continue;
      if (kind === "technician" && (person.technicianCourse || !person.forms.includes(formId))) continue;
      // Chi ha esaurito i corsi annuali può ancora abilitarsi su una Forma nota.
      if (kind === "instructor" && !person.forms.includes(formId) && getFormTrainingCount(person, year) >= limit) continue;
      if (canReach(person, formId, kind)) candidates.push(positions.get(person.id)!);
    }
    return { formId, order, count: coverage.get(formId) ?? 0, candidates };
  }).filter((form) => form.candidates.length);

  return (start) => {
    forms.sort((a, b) => a.count - b.count || a.order - b.order);
    for (const form of forms) {
      for (const index of form.candidates) {
        const outcome = start(index, form.formId);
        if (!outcome) continue;
        if (outcome === "covered") form.count++;
        return { formId: form.formId, personId: state.collaborators[index].id };
      }
    }
  };
}

function startNextCourse(state: GameState, kind: QuickTrainingKind, now: number, pick: CoursePicker) {
  let next = state;
  const choice = pick((index, formId) => {
    const person = state.collaborators[index];
    if (covers(person, formId, kind) || !canReach(person, formId, kind)) return;
    next = startTeacherCourse(state, person.id, formId, kind, now);
    if (next === state) return;
    return covers(next.collaborators[index], formId, kind) ? "covered" : "learn";
  });
  return { state: next, ...choice };
}

const MAX_COURSES = 1_000;

/** Il preventivo segue le stesse scelte del clic. Non pubblica stati intermedi
 * e non ricalcola la durata di tutti i corsi dopo ogni singolo avvio. */
export function previewMaxQuickTeacherTraining(state: GameState, kind: QuickTrainingKind, now: number) {
  const pick = createCoursePicker(state, kind);
  let balance = state.school.euros;
  let started = 0;
  if (kind === "technician") {
    const booked = new Set<number>();
    const leaving = getInstructorPendingReleaseIds(state);
    const quote: TryCourse = (index, formId) => {
      if (booked.has(index)) return;
      const booking = getTechnicianBooking(state, state.collaborators[index], formId, leaving);
      if (!booking || balance < booking.cost) return;
      booked.add(index);
      balance = roundCurrency(balance - booking.cost);
      return "covered";
    };
    while (started < MAX_COURSES && pick(quote)) started++;
  } else {
    const loads = new Map(getInstructorTeachingCounts(state.contacts, state.collaborators));
    const slots = createAutomaticInstructorSlots(
      state.collaborators, getInstructorPendingReleaseIds(state), loads,
      selectInstructorCapacity(state), isCourseXUnlocked(state.upgrades),
    );
    const plan = createTrainingStartPlan(state, now, loads, slots.pick);
    // Abilitazione e corso da allievo possono procedere in parallelo.
    const learning = new Set<number>();
    const qualifying = new Set<number>();
    const quote: TryCourse = (index, formId) => {
      const person = state.collaborators[index];
      const occupied = person.forms.includes(formId) ? qualifying : learning;
      if (occupied.has(index)) return;
      const result = plan.startFormTraining(person.id, formId);
      if (!result) return;
      occupied.add(index);
      const { training } = result;
      const teacher = training.instructorId ?? training.requestedInstructorId;
      if (teacher) loads.set(teacher, (loads.get(teacher) ?? 0) + 1);
      return training.trainingTrack === "athlete" ? "learn" : "covered";
    };
    while (started < MAX_COURSES && pick(quote)) started++;
    balance = plan.availableEuros;
  }
  return { started, cost: Math.round((state.school.euros - balance) * 100) / 100 };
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
  const pick = createCoursePicker(state, kind);
  let current = state;
  let started = 0;
  while (started < MAX_COURSES) {
    const next = startNextCourse(current, kind, now, pick).state;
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
