import {
  FORM_DEFINITIONS,
  getInternalInstructorQualificationCost,
  hasOwnInstructorCourse,
  hasPendingInstructorQualification,
  type FormDefinition,
} from "../content/forms";
import { applyQualifyingCourseDiscount } from "../content/upgrades";
import { GAME_CONFIG } from "./config";
import { getSpendableEuros } from "./debt";
import { roundCurrency } from "./economy";
import { getFormProgressionRank } from "./formProgression";
import { getInstructorCourseDemandByForm } from "./instructorDemand";
import { getInstructorTeachingCounts } from "./runtimeIndexes";
import { selectInstructorCapacity } from "./selectors";
import { covers, getTrainingInstructors, rankTrainingInstructors } from "./teacherCandidates";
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
  refresher: boolean;
  cost: number;
}

function availableTechnicians(state: GameState, staff: readonly Collaborator[], capacity: number) {
  const loads = new Map<string, number>();
  for (const person of state.collaborators) {
    const id = person.instructorCourse?.technicianId;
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
  if (person.instructorCourse || !person.forms.includes(id) ||
      hasPendingInstructorQualification(person, id) || person.technicianForms?.includes(id)) return false;
  if (!refresher) return !person.instructorForms.includes(id);
  // Anche il completamento della SIS rimuove il malus sulla stessa Forma.
  const booking = person.technicianCourseReservation;
  return person.eLearningInstructorForms?.includes(id) && person.technicianCourse?.formId !== id &&
    !(booking?.formId === id && booking.eligibleMonth <= month);
}

/** Anche il calendario può fermarsi alla prima possibilità senza valutare tutti gli iscritti. */
function* availableCourses(state: GameState): Generator<Course> {
  const funds = getSpendableEuros(state);
  if (!state.automation.autoTeachingEnabled || funds <= 0) return;
  const staff = getTrainingInstructors(state);
  const byForm = availableTechnicians(state, staff, selectInstructorCapacity(state));
  if (!byForm.size) return;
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
      if (trainees.length) yield { definition, technicians, trainees, refresher, cost };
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

function shortage({ refresher, coverage }: { refresher: boolean; coverage: Coverage }) {
  return refresher ? 0 : Math.max(0, coverage.demand - coverage.places);
}

interface Assignment {
  definition: FormDefinition;
  trainee: Collaborator;
  technician: Collaborator;
  refresher: boolean;
  cost: number;
}

/** La domanda resta costante nel passaggio. Ogni abilitazione aggiunge subito i posti in arrivo. */
export function* planInternalCourses(state: GameState): Generator<Assignment> {
  const courses = [...availableCourses(state)];
  if (!courses.length) return;
  const ranked = rankTrainingInstructors(state);
  const rank = new Map(ranked.map((person, index) => [person, index]));
  const demand = getInstructorCourseDemandByForm(state);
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
  const options = courses.map((course) => ({
    ...course, coverage: coverage.get(course.definition.id)!, next: 0,
  }));
  while (true) {
    // Solo due code per Forma. Un allievo scelto e un posto occupato restano tali per tutto il giro.
    const ready = options.filter((option) => {
      if (option.cost > funds || !option.technicians.some((tech) => tech.places > 0)) return false;
      while (option.next < option.trainees.length && assigned.has(option.trainees[option.next].id)) {
        option.next++;
      }
      return option.next < option.trainees.length;
    });
    if (!ready.length) return;
    ready.sort((a, b) =>
      shortage(b) - shortage(a) ||
      Number(b.refresher) - Number(a.refresher) ||
      a.coverage.teachers - b.coverage.teachers ||
      b.coverage.demand - a.coverage.demand ||
      rank.get(a.trainees[a.next])! - rank.get(b.trainees[b.next])! ||
      getFormProgressionRank(a.definition.id) - getFormProgressionRank(b.definition.id),
    );
    const { trainees, next, definition, technicians, cost, refresher, coverage: current } = ready[0];
    const trainee = trainees[next];
    const technician = technicians.filter((tech) => tech.places > 0).sort(compareTechnicians)[0];
    technician.places--;
    assigned.add(trainee.id);
    funds = roundCurrency(funds - cost);
    if (!refresher) {
      current.teachers++;
      current.places += places(trainee);
    }
    yield { trainee, technician: technician.person, definition, cost, refresher };
  }
}
