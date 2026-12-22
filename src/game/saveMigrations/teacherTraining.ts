import { COURSE_X_TITLE_REQUIREMENTS } from "../courseXTitles";
import { mapPersonTrainings } from "../trainingSlots";
import type { MigratableState } from "./types";

type SavedCollaborator = NonNullable<MigratableState["collaborators"]>[number];

/** Conserva i tempi già maturati sul vecchio corso interno, senza assegnare due attestati. */
export function normalizeCourseXTraining(person: SavedCollaborator): SavedCollaborator {
  if (person.instructorCourse?.formId !== "course-x" && person.training?.formId !== "course-x") return person;
  return mapPersonTrainings(person, (training, slot) => {
    if (training.formId !== "course-x" || slot === "technicianCourse") return training;
    if (slot === "instructorCourse" && training.technicianId) {
      const missing = COURSE_X_TITLE_REQUIREMENTS.find((id) =>
        person.forms.includes(id) && !person.instructorForms.includes(id)
      );
      return missing ? { ...training, formId: missing } : undefined;
    }
    if (slot !== "training" || training.trainingPhase === "instructor") return undefined;
    // Anche in attesa di spade, il Corso X è sempre e solo da allievo.
    return {
      ...training,
      trainingTrack: "athlete",
      trainingPhase: "athlete",
      includesInstructorCertification: undefined,
    };
  });
}

function migrateTraining<Training extends {
  formId: string;
  includesInstructorCertification?: boolean;
  trainingTrack?: string;
  trainingPhase?: string;
}>(training: Training | undefined): Training | undefined {
  if (!training || training.trainingTrack) return training;
  if (training.formId === "agonist-course") {
    return {
      ...training,
      trainingTrack: "agonist",
      trainingPhase: "agonist",
    };
  }
  return {
    ...training,
    trainingTrack: training.includesInstructorCertification
      ? "combined-instructor"
      : "athlete",
    trainingPhase: "athlete",
  };
}

export function migrateTeacherTrainingState(
  state: MigratableState,
): MigratableState {
  if (state.version !== 55) return state;

  const collaborators = (state.collaborators ?? []).map((collaborator) => ({
    ...collaborator,
    technicianForms: [...(collaborator.technicianForms ?? [])],
    training: migrateTraining(collaborator.training),
  }));
  const contacts = (state.contacts ?? []).map((contact) => ({
    ...contact,
    training: migrateTraining(contact.training),
  }));
  const retainedProgress = Object.fromEntries(
    Object.entries(state.legendaryCollaborators?.retainedProgress ?? {}).map(
      ([profileId, progress]) => [
        profileId,
        progress
          ? { ...progress, technicianForms: [...(progress.technicianForms ?? [])] }
          : progress,
      ],
    ),
  );

  return {
    ...state,
    version: 56,
    contacts,
    collaborators,
    legendaryCollaborators: state.legendaryCollaborators
      ? { ...state.legendaryCollaborators, retainedProgress }
      : state.legendaryCollaborators,
  };
}
