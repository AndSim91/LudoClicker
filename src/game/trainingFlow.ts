import { getReptileOrdinaryShare } from "./reptileSectors";
import { getSpendableEuros } from "./debt";
import {
  AGONIST_COURSE_ID,
  canTrainForm,
  getCollaboratorProductivity,
  getFormDefinition,
  getFormTrainingCount,
  getAgonistCourseRequiredSwords,
  getInstructorFormCost,
  getInstructorQualificationCost,
  getInstructorQualificationDuration,
  needsCourseXRecovery,
  getStudentFormCost,
  hasOwnInstructorCourse,
} from "../content/forms";
import {
  areAllFormBranchesUnlocked,
  getAnnualFormTrainingLimit,
  getInstructorBranchCapacityBonus,
  getUpgradeEffectTotal,
  isAgonistCourseUnlocked,
  isCourseXUnlocked,
} from "../content/upgrades";
import { getFormTrainingYear, isSummerBreak } from "./calendar";
import { GAME_CONFIG, getTechnicalArenaDurationMs } from "./config";
import { payForTraining } from "./trainingPayment";
import { reserveSwords } from "./equipment";
import { cancelAutomatedEventForCollaborator } from "./eventFlow";
import { processAutomaticEvents } from "./eventAutomationFlow";
import {
  getCollaboratorAssignmentCounts,
  getInstructorPendingReleaseIds,
} from "./collaboratorManagement";
import {
  selectAvailableInstructor,
  selectInstructorCapacity,
  selectInstructorTeachingCount,
} from "./selectors";
import {
  refreshTrainingDurations,
  scheduleTraining,
} from "./teacherTrainingFlow";
import { createTrainingStartPlan } from "./trainingStartPlan";
import type {
  CollaboratorAssignment,
  FormId,
  FormTrainingStartMode,
  GameState,
} from "./types";
import {
  chooseFormBranchPreferences,
  resolveFormTraining,
  resolveFormTrainingBatch,
  type TrainingFlowDependencies,
} from "./trainingResolution";
import { getWaitingTrainingsByPriority } from "./runtimeIndexes";
import { isCollaboratorAssignmentAvailable } from "./unlocks";
import {
  getQualifyingCourseCost,
  isTutorialInstructorScholarship,
  isWaitingForTutorialCourse,
  reserveFormSwords,
} from "./tutorialScholarship";

export {
  chooseFormBranchPreferences,
  resolveFormTraining,
  resolveFormTrainingBatch,
};
export type { TrainingFlowDependencies };

export function assignCollaborator(
  state: GameState,
  collaboratorId: string,
  assignment: CollaboratorAssignment,
  now = state.lastSavedAt,
): GameState {
  const collaborator = state.collaborators.find((candidate) => candidate.id === collaboratorId);
  if (
    !collaborator ||
    !isCollaboratorAssignmentAvailable(assignment, state.unlocks) ||
    state.collaboratorManagement.automaticShares
  ) return state;
  const reassignedState = {
    ...state,
    collaborators: state.collaborators.map((candidate) =>
      candidate.id === collaboratorId ? { ...candidate, assignment } : candidate,
    ),
  };
  const managedState = state.collaboratorManagement.aggregateViewUnlocked
    ? {
        ...reassignedState,
        collaboratorManagement: {
          ...reassignedState.collaboratorManagement,
          targets: getCollaboratorAssignmentCounts(reassignedState),
        },
      }
    : reassignedState;
  if (collaborator.assignment === "events" && assignment !== "events") {
    return cancelAutomatedEventForCollaborator(managedState, collaboratorId);
  }
  return assignment === "events"
    ? processAutomaticEvents(managedState, now)
    : managedState;
}

export function getAgonistCourseCost(state: GameState): number {
  if (isAgonistCourseUnlocked(state.upgrades)) return GAME_CONFIG.agonistCourseBaseCost;
  return GAME_CONFIG.technicalArenaBaseCost;
}

export function startAgonistCourse(
  state: GameState,
  personId: string,
  instructorId: string,
  now: number,
  automatic = false,
): GameState {
  const arenaLevel = state.upgrades["technical-arena"] ?? 0;
  const agonistCourseUnlocked = isAgonistCourseUnlocked(state.upgrades);
  const courseXUnlocked = isCourseXUnlocked(state.upgrades);
  if (
    arenaLevel < 1 ||
    !state.unlocks.forms ||
    isSummerBreak(state.school.currentMonth)
  ) return state;

  const collaborator = state.collaborators.find((candidate) => candidate.id === personId);
  const member = state.contacts.find((contact) =>
    contact.id === personId &&
    contact.status === "enrolled" &&
    !state.collaborators.some((existing) => existing.contactId === contact.id)
  );
  const student = collaborator ?? member;
  const athleteContact = collaborator
    ? state.contacts.find((contact) =>
        contact.id === collaborator.contactId && contact.status === "enrolled"
      )
    : member;
  const instructor = state.collaborators.find((collaborator) =>
    collaborator.id === instructorId &&
    collaborator.assignment === "instructor"
  );
  const pendingReleaseIds = getInstructorPendingReleaseIds(state);
  const trainingYear = getFormTrainingYear(state.school.currentMonth);
  const annualTrainingLimit = getAnnualFormTrainingLimit(state.upgrades);
  const usedAnnualSlots = student ? getFormTrainingCount(student, trainingYear) : 0;
  const remainingAnnualSlots = annualTrainingLimit - usedAnnualSlots;
  const capacity = selectInstructorCapacity(state);
  const cost = getAgonistCourseCost(state);
  const agonistCourseGrantsStats = agonistCourseUnlocked;
  if (
    !student ||
    !athleteContact ||
    !instructor ||
    instructor.id === personId ||
    pendingReleaseIds.has(instructor.id) ||
    (collaborator ? pendingReleaseIds.has(collaborator.id) : false) ||
    (courseXUnlocked && needsCourseXRecovery(student.forms)) ||
    student.training ||
    remainingAnnualSlots <= 0 ||
    student.lastAgonistCourseYear === trainingYear ||
    selectInstructorTeachingCount(state, instructor.id) >= capacity ||
    getSpendableEuros(state) < cost
  ) return state;

  const requiredSwords = getAgonistCourseRequiredSwords(student.forms);
  const reservedEquipment = reserveSwords(state.equipment, requiredSwords);
  if (!reservedEquipment) {
    const waitingTraining = {
      formId: AGONIST_COURSE_ID,
      startedAt: now,
      completesAt: now,
      status: "waitingForEquipment" as const,
      requestedInstructorId: instructor.id,
      equipmentUsed: requiredSwords,
      wearPerSword: GAME_CONFIG.equipmentLoadPerAgonistCourse,
      agonistCourseGrantsStats,
    };
    return {
      ...state,
      contacts: member
        ? state.contacts.map((contact) => contact.id === member.id
          ? { ...contact, training: waitingTraining }
          : contact)
        : state.contacts,
      collaborators: collaborator
        ? state.collaborators.map((candidate) => candidate.id === collaborator.id
          ? { ...candidate, training: waitingTraining }
          : candidate)
        : state.collaborators,
    };
  }

  const baseDuration = agonistCourseUnlocked
    ? GAME_CONFIG.agonistCourseDurationMs
    : getTechnicalArenaDurationMs(arenaLevel);
  const trainingSpeed = getCollaboratorProductivity(instructor, "instructor") *
    getReptileOrdinaryShare(state, "instructor");
  const training = scheduleTraining(
    state,
    personId,
    now,
    baseDuration / trainingSpeed,
    {
      formId: AGONIST_COURSE_ID,
      instructorId: instructor.id,
      status: "running" as const,
      equipmentUsed: requiredSwords,
      wearPerSword: GAME_CONFIG.equipmentLoadPerAgonistCourse,
      agonistCourseSlotsConsumed: remainingAnnualSlots,
      agonistCourseGrantsStats,
      trainingTrack: "agonist",
      trainingPhase: "agonist",
    },
  );
  return refreshTrainingDurations({
    ...state,
    equipment: reservedEquipment,
    school: payForTraining(state.school, cost, student, training, automatic),
    contacts: state.contacts.map((contact) => contact.id === athleteContact.id
      ? {
          ...contact,
          training: collaborator ? contact.training : training,
          lastFormTrainingYear: collaborator ? contact.lastFormTrainingYear : trainingYear,
          formTrainingYearCount: collaborator
            ? contact.formTrainingYearCount
            : annualTrainingLimit,
          lastAgonistCourseYear: trainingYear,
        }
      : contact),
    collaborators: collaborator
      ? state.collaborators.map((candidate) => candidate.id === collaborator.id
        ? {
            ...candidate,
            training,
            lastFormTrainingYear: trainingYear,
            formTrainingYearCount: annualTrainingLimit,
            lastAgonistCourseYear: trainingYear,
          }
        : candidate)
      : state.collaborators,
  }, now);
}

export function startFormTraining(
  state: GameState,
  personId: string,
  formId: FormId,
  now: number,
  mode: FormTrainingStartMode = "standard",
  automatic = false,
): GameState {
  if (!state.unlocks.forms) return state;
  const courseXUnlocked = isCourseXUnlocked(state.upgrades);
  const collaborator = state.collaborators.find((candidate) => candidate.id === personId);
  if (
    collaborator &&
    getInstructorPendingReleaseIds(state).has(collaborator.id)
  ) return state;
  const candidateForms = collaborator?.forms ?? state.contacts.find(
    (candidate) => candidate.id === personId,
  )?.forms ?? [];
  if (
    (!courseXUnlocked && formId === "course-x") ||
    (courseXUnlocked && needsCourseXRecovery(candidateForms) && formId !== "course-x")
  ) return state;
  const studentOnly = mode === "student-only";
  const qualificationOnly = Boolean(
    !studentOnly &&
    collaborator?.assignment === "instructor" &&
    collaborator.forms.includes(formId) &&
    hasOwnInstructorCourse(formId) &&
    !collaborator.instructorForms.includes(formId),
  );
  const canTrainAsInstructorInSummer = Boolean(
    !studentOnly &&
    collaborator?.assignment === "instructor" && hasOwnInstructorCourse(formId),
  );
  if (isSummerBreak(state.school.currentMonth) && !canTrainAsInstructorInSummer) return state;
  const member = state.contacts.find((candidate) =>
    candidate.id === personId &&
    candidate.status === "enrolled" &&
    !state.collaborators.some((existing) => existing.contactId === candidate.id),
  );
  const student = collaborator ?? member;
  const definition = getFormDefinition(formId);
  const trainingYear = getFormTrainingYear(state.school.currentMonth);
  const annualTrainingLimit = getAnnualFormTrainingLimit(state.upgrades);
  if (qualificationOnly && collaborator && definition) {
    const qualificationCost = getQualifyingCourseCost(
      state,
      getInstructorQualificationCost(definition.cost),
      formId,
    );
    if (collaborator.instructorCourse || getSpendableEuros(state) < qualificationCost) return state;
    const training = scheduleTraining(
      state,
      collaborator.id,
      now,
      getInstructorQualificationDuration(definition.durationMs) /
        (getCollaboratorProductivity(collaborator, "instructor") *
          getReptileOrdinaryShare(state, "instructor")),
      {
        formId,
        status: "running",
        equipmentUsed: 0,
        wearPerSword: 0,
        includesInstructorCertification: true,
        trainingTrack: "instructor",
        trainingPhase: "instructor",
      },
    );
    return {
      ...state,
      school: payForTraining(state.school, qualificationCost, collaborator, training, automatic),
      collaborators: state.collaborators.map((candidate) =>
        candidate.id === collaborator.id
          ? { ...candidate, instructorCourse: training }
          : candidate
      ),
    };
  }
  const instructorSelf = collaborator?.assignment === "instructor";
  // Durante l'anno didattico anche un Istruttore resta un possibile allievo:
  // un collega qualificato gli insegna prima la Forma come atleta. In estate
  // rimane invece disponibile il percorso combinato personale gia previsto.
  const instructor = !instructorSelf || !isSummerBreak(state.school.currentMonth)
    ? selectAvailableInstructor(state, formId, personId)
    : undefined;
  const instructorTrack = Boolean(
    !studentOnly &&
    instructorSelf && !instructor && hasOwnInstructorCourse(formId),
  );
  const scholarship = instructorTrack && isTutorialInstructorScholarship(state);
  const trainingCost = instructorTrack
    ? getQualifyingCourseCost(
        state,
        getInstructorFormCost(definition?.cost ?? 0),
        formId,
        scholarship,
      )
    : instructor
      ? getStudentFormCost(definition?.cost ?? 0)
      : definition?.cost ?? 0;
  const unrestrictedFormBranches = areAllFormBranchesUnlocked(state.upgrades);
  const branchCapacity = unrestrictedFormBranches
    ? 3
    : collaborator?.assignment === "instructor"
      ? Math.min(3, 1 + getInstructorBranchCapacityBonus(state.upgrades))
      : undefined;
  const instructorLearnedBranches = new Set(
    collaborator?.forms.flatMap((learnedFormId) => {
      const branch = getFormDefinition(learnedFormId)?.branch;
      return branch ? [branch] : [];
    }) ?? [],
  );
  const initialBranchCompatible = unrestrictedFormBranches ||
    !definition?.branch ||
    instructorLearnedBranches.size > 0 ||
    !collaborator?.formBranchPreferences?.length ||
    collaborator.formBranchPreferences.includes(definition.branch);
  if (
    !student ||
    !definition ||
    !canTrainForm(
      student,
      definition,
      trainingYear,
      branchCapacity,
      !unrestrictedFormBranches && collaborator?.assignment !== "instructor",
      annualTrainingLimit,
      courseXUnlocked,
    ) ||
    !initialBranchCompatible ||
    getSpendableEuros(state) < trainingCost
  ) return state;
  const { reservedEquipment, equipmentUsed, wearPerSword } = reserveFormSwords(
    state.equipment, definition, scholarship,
  );
  if (!reservedEquipment) {
    const waitingTraining = {
      formId,
      startedAt: now,
      completesAt: now,
      status: "waitingForEquipment" as const,
      requestedInstructorId: instructor?.id,
      equipmentUsed,
      wearPerSword,
      trainingTrack: studentOnly ? "athlete" as const : undefined,
    };
    return {
      ...state,
      contacts: member
        ? state.contacts.map((candidate) => candidate.id === member.id
          ? { ...candidate, training: waitingTraining }
          : candidate)
        : state.contacts,
      collaborators: collaborator
        ? state.collaborators.map((candidate) => candidate.id === collaborator.id
          ? { ...candidate, training: waitingTraining }
          : candidate)
        : state.collaborators,
    };
  }
  const trainingInstructor = instructor ?? (instructorTrack ? collaborator : undefined);
  const instructorTeachingSpeed = instructor
    ? 1 + getUpgradeEffectTotal(state.upgrades, "instructorTeachingSpeed")
    : 1;
  const trainingSpeed = trainingInstructor
    ? getCollaboratorProductivity(trainingInstructor, "instructor") * instructorTeachingSpeed *
      getReptileOrdinaryShare(state, "instructor")
    : 1;
  const training = scheduleTraining(
    state,
    personId,
    now,
    definition.durationMs / trainingSpeed,
    {
      formId,
      instructorId: instructor?.id,
      status: "running" as const,
      equipmentUsed,
      wearPerSword,
      includesInstructorCertification: instructorTrack || undefined,
      trainingTrack: instructorTrack ? "combined-instructor" : "athlete",
      trainingPhase: "athlete",
    },
  );
  const formTrainingYearCount = getFormTrainingCount(student, trainingYear) + 1;
  const nextState = {
    ...state,
    equipment: reservedEquipment,
    school: payForTraining(state.school, trainingCost, student, training, automatic),
    contacts: member
      ? state.contacts.map((candidate) => candidate.id === member.id
        ? {
            ...candidate,
            training,
            lastFormTrainingYear: trainingYear,
            formTrainingYearCount,
          }
        : candidate)
      : state.contacts,
    collaborators: collaborator
      ? state.collaborators.map((candidate) => candidate.id === collaborator.id
        ? {
            ...candidate,
            training,
            lastFormTrainingYear: trainingYear,
            formTrainingYearCount,
          }
        : candidate)
      : state.collaborators,
  };
  return refreshTrainingDurations(nextState, now);
}

/** A save can reopen on the paused tutorial, before the next tick can process the queue. */
export function restoreTutorialTraining(state: GameState): GameState {
  if (!isTutorialInstructorScholarship(state)) return state;
  const instructor = state.collaborators.find(isWaitingForTutorialCourse);
  if (!instructor) return state;

  const plan = createTrainingStartPlan(state, state.lastSavedAt);
  plan.restartWaitingTraining(instructor.id);
  return plan.commit();
}

export function processWaitingTrainings(
  state: GameState,
  now: number,
): GameState {
  const waitingPeople = getWaitingTrainingsByPriority(
    state.contacts,
    state.collaborators,
  );
  if (waitingPeople.length === 0) return state;

  const plan = createTrainingStartPlan(state, now);
  for (const person of waitingPeople) plan.restartWaitingTraining(person.id);
  return plan.commit();
}

