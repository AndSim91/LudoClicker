import {
  FORM_DEFINITIONS,
  getMissingInstructorForms,
  getTrainingCourseTitle,
} from "../../content/forms";
import { getTrainingTrack } from "../../game/teacherTrainingFlow";
import { getInternalInstructorTraining } from "../../game/trainingSlots";
import type { Collaborator, FormId, FormTraining, GameState } from "../../game/types";

export interface InstructorTeachingEntry {
  id: string;
  forms?: readonly FormId[];
  /** Mantiene la stessa identità visiva quando l'allievo diventa collaboratore. */
  contactId?: string;
  displayName: string;
  training: FormTraining;
  instructorId: string;
}

export interface AvailableInstructorCourse {
  instructor: Collaborator;
  formId: FormId;
}

export interface InternalInstructorCourseEntry {
  trainee: Collaborator;
  technician: Collaborator;
  formId: FormId;
  training: FormTraining;
}

interface InstructorTeachingEntriesCache {
  all: InstructorTeachingEntry[];
  withoutCourseX?: InstructorTeachingEntry[];
}

interface InternalInstructorCoursesCache {
  all: InternalInstructorCourseEntry[];
  withoutCourseX?: InternalInstructorCourseEntry[];
}

interface TechnicianCoursesCache {
  all: InstructorTeachingEntry[];
  withoutCourseX?: InstructorTeachingEntry[];
}

const instructorTeachingEntriesCache = new WeakMap<
  GameState["contacts"],
  WeakMap<GameState["collaborators"], InstructorTeachingEntriesCache>
>();
const internalInstructorCoursesCache = new WeakMap<
  readonly Collaborator[],
  InternalInstructorCoursesCache
>();
const technicianCoursesCache = new WeakMap<
  readonly Collaborator[],
  TechnicianCoursesCache
>();

function getRequestedInstructorId(training: FormTraining): string | undefined {
  return training.instructorId ?? training.requestedInstructorId;
}

export function getInstructorTeachingEntries(
  state: Pick<GameState, "contacts" | "collaborators">,
  courseXUnlocked = true,
): InstructorTeachingEntry[] {
  let byCollaborators = instructorTeachingEntriesCache.get(state.contacts);
  if (!byCollaborators) {
    byCollaborators = new WeakMap();
    instructorTeachingEntriesCache.set(state.contacts, byCollaborators);
  }
  let cached = byCollaborators.get(state.collaborators);
  if (!cached) {
    const all: InstructorTeachingEntry[] = [];
    for (const contact of state.contacts) {
      if (!contact.training) continue;
      const instructorId = getRequestedInstructorId(contact.training);
      if (!instructorId) continue;
      all.push({
        id: contact.id,
        forms: contact.forms,
        displayName: `${contact.firstName} ${contact.lastName}`,
        training: contact.training,
        instructorId,
      });
    }
    for (const collaborator of state.collaborators) {
      if (!collaborator.training) continue;
      const instructorId = getRequestedInstructorId(collaborator.training);
      if (!instructorId) continue;
      all.push({
        id: collaborator.id,
        contactId: collaborator.contactId,
        forms: collaborator.forms,
        displayName: collaborator.displayName,
        training: collaborator.training,
        instructorId,
      });
    }
    cached = { all };
    byCollaborators.set(state.collaborators, cached);
  }
  if (courseXUnlocked) return cached.all;
  cached.withoutCourseX ??= cached.all.filter(
    (entry) => entry.training.formId !== "course-x",
  );
  return cached.withoutCourseX;
}

export function getInstructorTrainingProgress(training: FormTraining, now: number): number {
  if (training.status === "waitingForEquipment") return 0;
  const duration = training.completesAt - training.startedAt;
  return duration <= 0
    ? 100
    : Math.min(100, Math.max(0, ((now - training.startedAt) / duration) * 100));
}

export function getAggregateInstructorProgress(
  entries: readonly InstructorTeachingEntry[],
  now: number,
): number | undefined {
  if (entries.length === 0) return undefined;
  return entries.reduce(
    (total, entry) => total + getInstructorTrainingProgress(entry.training, now),
    0,
  ) / entries.length;
}

export function getInstructorCoverageForms(
  instructors: readonly Collaborator[],
  courseXUnlocked = true,
): FormId[] {
  const certified = new Set<FormId>(
    instructors.flatMap((instructor) => instructor.instructorForms),
  );
  return FORM_DEFINITIONS.flatMap((definition) =>
    (courseXUnlocked || definition.id !== "course-x") && certified.has(definition.id)
      ? [definition.id]
      : [],
  );
}

export function getTechnicianCoverageForms(
  instructors: readonly Collaborator[],
  courseXUnlocked = true,
): FormId[] {
  const qualified = new Set<FormId>(
    instructors.flatMap((instructor) => instructor.technicianForms ?? []),
  );
  return FORM_DEFINITIONS.flatMap((definition) =>
    (courseXUnlocked || definition.id !== "course-x") && qualified.has(definition.id)
      ? [definition.id]
      : [],
  );
}

/** Quanti Istruttori hanno già la qualifica (o il titolo di Tecnico) per ciascuna Forma. */
export function countQualifiedInstructors(
  instructors: readonly Collaborator[],
  kind: "instructor" | "technician",
): Map<FormId, number> {
  const counts = new Map<FormId, number>();
  for (const instructor of instructors) {
    const forms = kind === "instructor" ? instructor.instructorForms : instructor.technicianForms ?? [];
    for (const formId of forms) counts.set(formId, (counts.get(formId) ?? 0) + 1);
  }
  return counts;
}

export function getInternalInstructorCourseEntries(
  collaborators: readonly Collaborator[],
  courseXUnlocked = true,
): InternalInstructorCourseEntry[] {
  let cached = internalInstructorCoursesCache.get(collaborators);
  if (cached) {
    if (courseXUnlocked) return cached.all;
    cached.withoutCourseX ??= cached.all.filter(
      (entry) => entry.training.formId !== "course-x",
    );
    return cached.withoutCourseX;
  }
  const collaboratorsById = new Map(
    collaborators.map((collaborator) => [collaborator.id, collaborator]),
  );
  const all = collaborators.flatMap((trainee) => {
    const training = getInternalInstructorTraining(trainee);
    const technician = training?.technicianId
      ? collaboratorsById.get(training.technicianId)
      : undefined;
    return training &&
      technician &&
      training.formId !== "agonist-course"
      ? [{ trainee, technician, formId: training.formId, training }]
      : [];
  });
  cached = { all };
  internalInstructorCoursesCache.set(collaborators, cached);
  if (courseXUnlocked) return all;
  cached.withoutCourseX = all.filter(
    (entry) => entry.training.formId !== "course-x",
  );
  return cached.withoutCourseX;
}

export function getTechnicianCourseEntries(
  collaborators: readonly Collaborator[],
  courseXUnlocked = true,
): InstructorTeachingEntry[] {
  let cached = technicianCoursesCache.get(collaborators);
  if (!cached) {
    const all = collaborators.flatMap((trainee) => {
      const training = trainee.technicianCourse;
      return training
        ? [{
            id: trainee.id,
            displayName: trainee.displayName,
            training,
            instructorId: trainee.id,
          }]
        : [];
    });
    cached = { all };
    technicianCoursesCache.set(collaborators, cached);
  }
  if (courseXUnlocked) return cached.all;
  cached.withoutCourseX ??= cached.all.filter(
    (entry) => entry.training.formId !== "course-x",
  );
  return cached.withoutCourseX;
}

export function getAvailableInstructorCourseCount(
  instructors: readonly Collaborator[],
  courseXUnlocked = true,
): number {
  return getAvailableInstructorCourses(instructors, courseXUnlocked).length;
}

export function getAvailableInstructorCourses(
  instructors: readonly Collaborator[],
  courseXUnlocked = true,
): AvailableInstructorCourse[] {
  return instructors.flatMap((instructor) =>
    getMissingInstructorForms(instructor)
      .filter((formId) => courseXUnlocked || formId !== "course-x")
      .map((formId) => ({ instructor, formId })),
  );
}

export function getInstructorTeachingTitle(
  entry: InstructorTeachingEntry,
  agonistCourseUnlocked: boolean,
): string {
  return getTrainingCourseTitle(
    entry.training.formId,
    agonistCourseUnlocked,
    entry.training.agonistCourseGrantsStats,
  );
}

/** Copertura didattica (concept C5): chi ha l'attestato e chi lo sta prendendo, per Forma. */
export interface FormCoverageCount {
  instructors: number;
  technicians: number;
  studyingInstructors: number;
  studyingTechnicians: number;
}

export function getFormCoverageCounts(instructors: readonly Collaborator[]): Map<FormId, FormCoverageCount> {
  const counts = new Map<FormId, FormCoverageCount>();
  const bump = (formId: FormId, key: keyof FormCoverageCount) => {
    const entry = counts.get(formId) ?? { instructors: 0, technicians: 0, studyingInstructors: 0, studyingTechnicians: 0 };
    entry[key] += 1;
    counts.set(formId, entry);
  };
  for (const instructor of instructors) {
    const technicianForms = instructor.technicianForms ?? [];
    instructor.instructorForms.forEach((formId) => bump(formId, "instructors"));
    technicianForms.forEach((formId) => bump(formId, "technicians"));
    const training = instructor.training;
    const track = training ? getTrainingTrack(training) : undefined;
    const trainingForm = training?.formId as FormId | undefined;
    if (trainingForm && track === "combined-instructor" &&
      !instructor.instructorForms.includes(trainingForm)) {
      bump(trainingForm, "studyingInstructors");
    }
    const instructorCourseForm = instructor.instructorCourse?.formId as FormId | undefined;
    if (
      instructorCourseForm &&
      instructorCourseForm !== trainingForm &&
      !instructor.instructorForms.includes(instructorCourseForm)
    ) bump(instructorCourseForm, "studyingInstructors");
    // Corso Tecnici in corso o prenotato alla SIS.
    const technicianTarget = instructor.technicianCourseReservation?.formId ??
      (instructor.technicianCourse?.formId as FormId | undefined);
    if (technicianTarget && !technicianForms.includes(technicianTarget)) bump(technicianTarget, "studyingTechnicians");
  }
  return counts;
}
