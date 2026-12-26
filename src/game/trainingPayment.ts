import { getTrainingCourseTitle } from "../content/forms";
import { roundCurrency } from "./economy";
import { withFunds } from "./fundsHistory";
import type { Collaborator, Contact, FormTraining, GameState } from "./types";

/** Both single starts and automatic batches pay only when the lesson actually begins. */
export function payForTraining(
  school: GameState["school"],
  cost: number,
  student: Contact | Collaborator,
  training: FormTraining,
  automatic: boolean,
) {
  const name = "displayName" in student ? student.displayName : `${student.firstName} ${student.lastName}`;
  const course = getTrainingCourseTitle(training.formId, true, training.agonistCourseGrantsStats);
  const title = training.trainingTrack === "instructor"
    ? `Abilitazione · ${course}`
    : training.trainingTrack === "combined-instructor" ? `${course} e abilitazione` : course;
  return withFunds(school, roundCurrency(school.euros - cost), "course", `${title} · ${name}`, { automatic });
}
