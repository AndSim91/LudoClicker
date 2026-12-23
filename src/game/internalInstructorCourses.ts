import {
  FORM_DEFINITIONS,
  canTrainForm,
  getInternalInstructorQualificationCost,
  getStudentFormCost,
  hasOwnInstructorCourse,
  hasPendingInstructorQualification,
  isInitialBranchCompatible,
  type FormDefinition,
} from "../content/forms";
import {
  applyQualifyingCourseDiscount, areAllFormBranchesUnlocked,
  getAnnualFormTrainingLimit, getInstructorStudentBranchCapacity, isCourseXUnlocked,
} from "../content/upgrades";
import { getFormTrainingYear, isSummerBreak } from "./calendar";
import { GAME_CONFIG } from "./config";
import { getSpendableEuros } from "./debt";
import { roundCurrency } from "./economy";
import { getAvailableSwords } from "./equipment";
import { getFormProgressionRank } from "./formProgression";
import { getInstructorCourseDemandByForm } from "./instructorDemand";
import { getInstructorTeachingCounts } from "./runtimeIndexes";
import { selectInstructorCapacity } from "./selectors";
import { covers, getTrainingInstructors, QUICK_TRAINING_FORM_ORDER, rankTrainingInstructors } from "./teacherCandidates";
import { getInternalInstructorTraining } from "./trainingSlots";
import type { Collaborator, FormId, GameState } from "./types";

interface Technician {
  person: Collaborator;
  versatility: number;
  places: number;
}

interface Course {
  definition: FormDefinition;
  technicians: Technician[];
  trainees: Collaborator[];
  kind: "qualification" | "refresher" | "combined";
  cost: number;
}

function availableTechnicians(state: GameState, staff: readonly Collaborator[], capacity: number) {
  const loads = new Map<string, number>();
  for (const person of state.collaborators) {
    const id = getInternalInstructorTraining(person)?.technicianId;
    if (id) loads.set(id, (loads.get(id) ?? 0) + 1);
  }
  const byForm = new Map<FormId, Technician[]>();
  for (const person of staff) {
    const places = capacity - (loads.get(person.id) ?? 0);
    if (places <= 0 || !person.technicianForms?.length) continue;
    const forms = person.technicianForms.filter(hasOwnInstructorCourse);
    // I posti dello stesso Tecnico sono condivisi fra tutte le sue Forme.
    const technician = { person, places, versatility: forms.length };
    for (const form of forms) {
      const teachers = byForm.get(form) ?? [];
      teachers.push(technician);
      byForm.set(form, teachers);
    }
  }
  return byForm;
}

function eligible(person: Collaborator, id: FormId, refresher: boolean, month: number) {
  if (person.instructorCourse || person.training?.technicianId || !person.forms.includes(id) ||
      hasPendingInstructorQualification(person, id) || person.technicianForms?.includes(id)) return false;
  if (!refresher) return !person.instructorForms.includes(id);
  // Anche il completamento della SIS rimuove il malus sulla stessa Forma.
  const booking = person.technicianCourseReservation;
  return person.eLearningInstructorForms?.includes(id) && person.technicianCourse?.formId !== id &&
    !(booking?.formId === id && booking.eligibleMonth <= month);
}

function summerCandidates(state: GameState, staff: readonly Collaborator[]) {
  if (!state.unlocks.forms || !isSummerBreak(state.school.currentMonth) || state.annual?.planningOpen) return;
  const swords = getAvailableSwords(state.equipment);
  if (!swords) return;
  const year = getFormTrainingYear(state.school.currentMonth);
  const limit = getAnnualFormTrainingLimit(state.upgrades);
  const branches = getInstructorStudentBranchCapacity(state.upgrades);
  const unrestricted = areAllFormBranchesUnlocked(state.upgrades);
  const courseX = isCourseXUnlocked(state.upgrades);
  const free = staff.filter((person) => !person.training && !person.instructorCourse);
  return (definition: FormDefinition) => definition.requiredSwords > swords ? [] :
    free.filter((person) =>
      !person.instructorForms.includes(definition.id) && !person.technicianForms?.includes(definition.id) &&
      canTrainForm(person, definition, year, branches, false, limit, courseX) &&
      isInitialBranchCompatible(person, definition, unrestricted));
}

/** Anche il calendario può fermarsi alla prima possibilità senza valutare tutti gli iscritti. */
function* availableCourses(state: GameState): Generator<Course> {
  const funds = getSpendableEuros(state);
  if (!state.automation.autoTeachingEnabled || funds <= 0) return;
  const staff = getTrainingInstructors(state);
  const byForm = availableTechnicians(state, staff, selectInstructorCapacity(state));
  if (!byForm.size) return;
  const learners = summerCandidates(state, staff);
  for (const definition of FORM_DEFINITIONS) {
    const technicians = byForm.get(definition.id);
    if (!technicians) continue;
    const base = getInternalInstructorQualificationCost(definition.cost);
    for (const refresher of [false, true]) {
      const cost = applyQualifyingCourseDiscount(
        state.upgrades, base * (refresher ? GAME_CONFIG.refresherCourseCostShare : 1),
      );
      if (cost > funds) continue;
      const trainees = staff.filter((person) =>
        eligible(person, definition.id, refresher, state.school.currentMonth));
      if (trainees.length) {
        yield { definition, technicians, trainees, kind: refresher ? "refresher" : "qualification", cost };
      }
      if (!refresher && learners) {
        // Lo sconto del Servizio si applica alla sola abilitazione interna.
        const total = roundCurrency(getStudentFormCost(definition.cost) + cost);
        if (total > funds) continue;
        const candidates = learners(definition);
        if (candidates.length) yield { definition, technicians, trainees: candidates, kind: "combined", cost: total };
      }
    }
  }
}

export function canStartInternalCourse(state: GameState): boolean {
  return !availableCourses(state).next().done;
}

function compareTechnicians(a: Technician, b: Technician) {
  return a.versatility - b.versatility || b.places - a.places ||
    a.person.joinedAt - b.person.joinedAt || a.person.id.localeCompare(b.person.id);
}

interface Coverage {
  demand: number;
  teachers: number;
  places: number;
}

function shortage({ kind, coverage }: { kind: Course["kind"]; coverage: Coverage }) {
  return kind === "refresher" ? 0 : Math.max(0, coverage.demand - coverage.places);
}

interface Assignment extends Pick<Course, "definition" | "kind" | "cost"> {
  trainee: Collaborator;
  technician: Collaborator;
}

/** La domanda resta costante nel passaggio. Ogni abilitazione aggiunge subito i posti in arrivo. */
export function* planInternalCourses(state: GameState): Generator<Assignment> {
  const courses = [...availableCourses(state)];
  if (!courses.length) return;
  const ranked = rankTrainingInstructors(state);
  const rank = new Map(ranked.map((person, index) => [person, index]));
  const internalLearners = new Map<FormId, Set<Collaborator>>();
  for (const course of courses) {
    if (course.kind === "combined") internalLearners.set(course.definition.id, new Set(course.trainees));
  }
  const demand = getInstructorCourseDemandByForm(state, internalLearners);
  const capacity = selectInstructorCapacity(state);
  const loads = getInstructorTeachingCounts(state.contacts, state.collaborators);
  const places = (person: Collaborator) => Math.max(0, capacity - (loads.get(person.id) ?? 0));
  const coverage = new Map<FormId, Coverage>();
  for (const course of courses) {
    const id = course.definition.id;
    course.trainees.sort((a, b) => rank.get(a)! - rank.get(b)!);
    if (coverage.has(id)) continue;
    const teachers = ranked.filter((person) => covers(person, id, "instructor"));
    coverage.set(id, {
      demand: demand.get(id) ?? 0,
      teachers: teachers.length,
      places: teachers.reduce((sum, person) => sum + places(person), 0),
    });
  }

  const assigned = new Set<string>();
  let funds = getSpendableEuros(state);
  let swords = getAvailableSwords(state.equipment);
  const options = courses.map((course) => ({
    ...course, coverage: coverage.get(course.definition.id)!, next: 0,
  }));
  while (true) {
    // Un allievo scelto e un posto occupato restano tali per tutto il giro.
    const ready = options.filter((option) => {
      if (option.kind === "combined" && option.definition.requiredSwords > swords) return false;
      if (option.cost > funds || !option.technicians.some((tech) => tech.places > 0)) return false;
      while (option.next < option.trainees.length && assigned.has(option.trainees[option.next].id)) {
        option.next++;
      }
      return option.next < option.trainees.length;
    });
    if (!ready.length) return;
    ready.sort((a, b) => {
      const urgent = Number(shortage(b) > 0) - Number(shortage(a) > 0);
      if (urgent) return urgent;
      // Prima chi può già abilitarsi. Per i percorsi completi bilanciamo le
      // Forme come l'Ufficio formazione, includendo i posti appena assegnati.
      if (a.kind === "combined" && b.kind === "combined") {
        return a.coverage.teachers - b.coverage.teachers ||
          QUICK_TRAINING_FORM_ORDER.indexOf(a.definition.id) - QUICK_TRAINING_FORM_ORDER.indexOf(b.definition.id);
      }
      return Number(a.kind === "combined") - Number(b.kind === "combined") ||
        shortage(b) - shortage(a) ||
        Number(b.kind === "refresher") - Number(a.kind === "refresher") ||
        a.coverage.teachers - b.coverage.teachers ||
        b.coverage.demand - a.coverage.demand ||
        rank.get(a.trainees[a.next])! - rank.get(b.trainees[b.next])! ||
        getFormProgressionRank(a.definition.id) - getFormProgressionRank(b.definition.id);
    });
    const { trainees, next, definition, technicians, cost, kind, coverage: current } = ready[0];
    const trainee = trainees[next];
    const technician = technicians.filter((tech) => tech.places > 0).sort(compareTechnicians)[0];
    technician.places--;
    assigned.add(trainee.id);
    funds = roundCurrency(funds - cost);
    if (kind === "combined") swords -= definition.requiredSwords;
    if (kind !== "refresher") {
      current.teachers++;
      current.places += places(trainee);
    }
    yield { trainee, technician: technician.person, definition, cost, kind };
  }
}
