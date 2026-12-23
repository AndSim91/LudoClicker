import { getPeopleInTraining } from "./runtimeIndexes";
import type { FormTraining, GameState } from "./types";

/** Ogni attività riceve il proprio peso diviso per la somma dei pesi attivi. */
export const ACTIVITY_WEIGHTS = {
  /** Ogni corso frequentato pesa 1. */
  followedCourse: 1,
  /** Tutti gli allievi dell'Istruttore formano una sola classe. */
  studentClass: 2,
  /** L'intera classe del Tecnico pesa 3, anche quando segue più aspiranti. */
  instructorCourseTaught: 3,
} as const;

const loadCache = new WeakMap<GameState["contacts"],
  WeakMap<GameState["collaborators"], ReadonlyMap<string, number>>>();

function isRunning(training: FormTraining | undefined): training is FormTraining {
  return Boolean(training && training.status !== "waitingForEquipment");
}

/** I pesi dipendono solo dalle lezioni attive, anche se cambiano il mese o gli incarichi. */
export function getTrainingLoads(state: GameState): ReadonlyMap<string, number> {
  let byStaff = loadCache.get(state.contacts);
  if (!byStaff) {
    byStaff = new WeakMap();
    loadCache.set(state.contacts, byStaff);
  }
  const cached = byStaff.get(state.collaborators);
  if (cached) return cached;

  const totalWeights = new Map<string, number>();
  const add = (id: string, weight: number) =>
    totalWeights.set(id, (totalWeights.get(id) ?? 0) + weight);
  const classTeacherIds = new Set<string>();
  const courseTeacherIds = new Set<string>();
  for (const person of getPeopleInTraining(state.contacts)) {
    if (isRunning(person.training) && person.training.instructorId) {
      classTeacherIds.add(person.training.instructorId);
    }
  }
  for (const collaborator of getPeopleInTraining(state.collaborators)) {
    const { training, instructorCourse, technicianCourse } = collaborator;
    if (isRunning(training)) {
      add(collaborator.id, ACTIVITY_WEIGHTS.followedCourse);
      if (training.instructorId) classTeacherIds.add(training.instructorId);
      if (training.technicianId) courseTeacherIds.add(training.technicianId);
    }
    if (isRunning(instructorCourse)) {
      add(collaborator.id, ACTIVITY_WEIGHTS.followedCourse);
      if (instructorCourse.technicianId) courseTeacherIds.add(instructorCourse.technicianId);
    }
    if (isRunning(technicianCourse)) add(collaborator.id, ACTIVITY_WEIGHTS.followedCourse);
  }
  for (const id of classTeacherIds) add(id, ACTIVITY_WEIGHTS.studentClass);
  for (const id of courseTeacherIds) add(id, ACTIVITY_WEIGHTS.instructorCourseTaught);
  byStaff.set(state.collaborators, totalWeights);
  return totalWeights;
}
