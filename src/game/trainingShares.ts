import { getCollaboratorsById } from "./runtimeIndexes";
import { selectAthleticPreparationInstructorIds } from "./selectors";
import { ACTIVITY_WEIGHTS, getTrainingLoads } from "./trainingLoad";
import { getTrainingSlot, type TrainingSlot } from "./trainingSlots";
import type { FormTraining, GameState } from "./types";

/** Share of the capacity of `personId` that goes to an activity of `weight`. */
export function getActivityShare(state: GameState, personId: string, weight: number): number {
  const total = getTrainingLoads(state).get(personId) ?? 0;
  return total <= weight ? 1 : weight / total;
}

/** Share of an Istruttore's capacity that goes to Preparazione atletica (0 if not doing it). */
export function getAthleticPreparationShare(state: GameState, collaboratorId: string): number {
  return Number(selectAthleticPreparationInstructorIds(state).has(collaboratorId));
}

/**
 * Speed of a course (1 = full): the lower of the student's share and the share
 * the teacher gives to it, so a teacher who slows down slows his allievi too.
 */
export function getTrainingRate(
  state: GameState,
  personId: string,
  training: FormTraining,
  slot: TrainingSlot = getTrainingSlot(training),
): number {
  const isCollaborator = getCollaboratorsById(state.collaborators).has(personId);
  let rate = isCollaborator
    ? getActivityShare(state, personId, ACTIVITY_WEIGHTS.followedCourse)
    : 1;
  if (slot === "training" && training.instructorId) {
    rate = Math.min(
      rate,
      getActivityShare(state, training.instructorId, ACTIVITY_WEIGHTS.studentClass),
    );
  }
  if (slot === "instructorCourse" && training.technicianId) {
    rate = Math.min(
      rate,
      getActivityShare(state, training.technicianId, ACTIVITY_WEIGHTS.instructorCourseTaught),
    );
  }
  return rate;
}
