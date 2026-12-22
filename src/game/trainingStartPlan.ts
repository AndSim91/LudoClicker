import { getInstructorWorkRate } from "./sectorMastery";
import { isDebtBlocked } from "./debt";
import {
  AGONIST_COURSE_ID,
  canTrainForm,
  getAgonistCourseRequiredSwords,
  getFormDefinition,
  getFormTrainingCount,
  getInstructorFormCost,
  getInstructorQualificationCost,
  getInstructorQualificationDuration,
  getStudentFormCost,
  isAgonistCourse,
  hasOwnInstructorCourse,
  isInstructorForm,
  needsCourseXRecovery,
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
import { getInstructorPendingReleaseIds } from "./collaboratorManagement";
import { GAME_CONFIG, getTechnicalArenaDurationMs } from "./config";
import { payForTraining } from "./trainingPayment";
import { getAvailableSwords, reserveSwords } from "./equipment";
import { getContactsById, getInstructorTeachingCounts } from "./runtimeIndexes";
import {
  compareInstructorTeachingPriority,
  hasOrdinaryInstructorForForm,
  selectInstructorCapacity,
} from "./selectors";
import {
  refreshTrainingDurations,
  scheduleTraining,
} from "./teacherTrainingFlow";
import type {
  Collaborator,
  Contact,
  FormId,
  FormTraining,
  FormTrainingStartMode,
  GameState,
} from "./types";
import {
  getQualifyingCourseCost,
  isTutorialInstructorScholarship,
  isWaitingForTutorialCourse,
  reserveFormSwords,
} from "./tutorialScholarship";

export interface TrainingStartResult {
  training: FormTraining;
}

/**
 * Accumula più avvii didattici senza ricopiare gli elenchi a ogni allievo.
 * Le modifiche diventano un nuovo GameState soltanto con commit().
 */
export interface TrainingStartPlan {
  readonly availableEuros: number;
  startFormTraining(
    personId: string,
    formId: FormId,
    mode?: FormTrainingStartMode,
  ): TrainingStartResult | undefined;
  startAgonistCourse(
    personId: string,
    instructorId: string,
  ): TrainingStartResult | undefined;
  restartWaitingTraining(personId: string): TrainingStartResult | undefined;
  commit(): GameState;
}

export type TrainingStartPlanFactory = (
  state: GameState,
  now: number,
  // Il flusso aggiorna questa stessa mappa dopo ogni assegnazione accettata.
  teachingCounts: Map<string, number>,
) => TrainingStartPlan;

function getAgonistCourseCost(state: GameState): number {
  if (isAgonistCourseUnlocked(state.upgrades)) return GAME_CONFIG.agonistCourseBaseCost;
  return GAME_CONFIG.technicalArenaBaseCost;
}

class BatchedTrainingStartPlan implements TrainingStartPlan {
  private readonly contactsById: Map<string, Contact>;
  private readonly collaboratorsById: Map<string, Collaborator>;
  private readonly collaboratorContactIds: Set<string>;
  private readonly changedContactIds = new Set<string>();
  private readonly changedCollaboratorIds = new Set<string>();
  private readonly pendingReleaseIds: ReadonlySet<string>;
  private readonly capacity: number;
  private readonly courseXUnlocked: boolean;
  private readonly unrestrictedFormBranches: boolean;
  private readonly trainingYear: number;
  private readonly annualTrainingLimit: number;
  private equipment: GameState["equipment"];
  private school: GameState["school"];
  private scholarshipAvailable: boolean;
  private changed = false;
  private refreshDurationsOnCommit = false;
  /** Instructors who know each Forma, built on first use: a pass starts many courses. */
  private readonly instructorIdsByForm = new Map<FormId, string[]>();

  constructor(
    private readonly state: GameState,
    private readonly now: number,
    private readonly teachingCounts: Map<string, number>,
  ) {
    this.contactsById = new Map(getContactsById(state.contacts));
    this.collaboratorsById = new Map(
      state.collaborators.map((collaborator) => [collaborator.id, collaborator]),
    );
    this.collaboratorContactIds = new Set(
      state.collaborators.map((collaborator) => collaborator.contactId),
    );
    this.pendingReleaseIds = getInstructorPendingReleaseIds(state);
    this.capacity = selectInstructorCapacity(state);
    this.courseXUnlocked = isCourseXUnlocked(state.upgrades);
    this.unrestrictedFormBranches = areAllFormBranchesUnlocked(state.upgrades);
    this.trainingYear = getFormTrainingYear(state.school.currentMonth);
    this.annualTrainingLimit = getAnnualFormTrainingLimit(state.upgrades);
    this.equipment = state.equipment;
    this.school = state.school;
    this.scholarshipAvailable = isTutorialInstructorScholarship(state);
  }

  get availableEuros(): number {
    return this.school.euros;
  }

  /** Overdue debt: courses stop (src/game/debt.ts). */
  private spendable(): number {
    return isDebtBlocked(this.state) ? 0 : this.school.euros;
  }

  private updateContact(contact: Contact): void {
    this.contactsById.set(contact.id, contact);
    this.changedContactIds.add(contact.id);
    this.changed = true;
  }

  private updateCollaborator(collaborator: Collaborator): void {
    this.collaboratorsById.set(collaborator.id, collaborator);
    this.changedCollaboratorIds.add(collaborator.id);
    this.changed = true;
  }

  private updateTeachingCount(instructorId: string | undefined, delta: number): void {
    if (!instructorId || delta === 0) return;
    const nextCount = Math.max(0, (this.teachingCounts.get(instructorId) ?? 0) + delta);
    if (nextCount === 0) this.teachingCounts.delete(instructorId);
    else this.teachingCounts.set(instructorId, nextCount);
  }

  restartWaitingTraining(personId: string): TrainingStartResult | undefined {
    const contact = this.contactsById.get(personId);
    const collaborator = this.collaboratorsById.get(personId);
    const person = collaborator ?? contact;
    const waiting = person?.training;
    if (!person || waiting?.status !== "waitingForEquipment") return undefined;

    const previousInstructorId = waiting.instructorId ?? waiting.requestedInstructorId;
    // Drop an unpaid e-Learning request if its last teacher left. The slot is
    // then free for the ordinary course, even before a sword becomes available.
    const invalidRequest = isAgonistCourse(waiting.formId)
      ? previousInstructorId === personId
      : waiting.eLearning && (
          collaborator?.assignment !== "instructor" ||
          !hasOrdinaryInstructorForForm(this.state, waiting.formId)
        );
    if (invalidRequest) {
      this.updateTeachingCount(previousInstructorId, -1);
      if (collaborator) this.updateCollaborator({ ...collaborator, training: undefined });
      else if (contact) this.updateContact({ ...contact, training: undefined });
      return undefined;
    }

    const requiredSwords = waiting.equipmentUsed ?? 1;
    if (
      getAvailableSwords(this.equipment) < requiredSwords &&
      !(this.scholarshipAvailable && isWaitingForTutorialCourse(collaborator))
    ) return undefined;

    this.updateTeachingCount(previousInstructorId, -1);
    if (collaborator) this.updateCollaborator({ ...collaborator, training: undefined });
    else if (contact) this.updateContact({ ...contact, training: undefined });

    const restarted = isAgonistCourse(waiting.formId)
      ? this.startAgonistCourse(personId, waiting.requestedInstructorId ?? "")
      : this.startFormTraining(
          personId,
          waiting.formId,
          waiting.trainingTrack === "athlete" ? "student-only" : "standard",
        );
    if (restarted) {
      const restartedCollaborator = waiting.eLearning
        ? this.collaboratorsById.get(personId)
        : undefined;
      if (restartedCollaborator?.training) {
        this.updateCollaborator({
          ...restartedCollaborator,
          training: { ...restartedCollaborator.training, eLearning: true },
        });
      }
      this.updateTeachingCount(
        restarted.training.instructorId ?? restarted.training.requestedInstructorId,
        1,
      );
      return restarted;
    }

    const currentContact = this.contactsById.get(personId);
    const currentCollaborator = this.collaboratorsById.get(personId);
    if (currentCollaborator) {
      this.updateCollaborator({ ...currentCollaborator, training: waiting });
    } else if (currentContact) {
      this.updateContact({ ...currentContact, training: waiting });
    }
    this.updateTeachingCount(previousInstructorId, 1);
    return undefined;
  }

  private selectAvailableInstructor(
    formId: FormId,
    studentId?: string,
  ): Collaborator | undefined {
    if (formId === "course-x" && !this.courseXUnlocked) return undefined;
    let candidateIds = this.instructorIdsByForm.get(formId);
    if (!candidateIds) {
      // Everything here holds for the whole plan; only loads change course by course.
      const needsQualification = isInstructorForm(formId);
      candidateIds = this.state.collaborators
        .filter((collaborator) =>
          collaborator.assignment === "instructor" &&
          !this.pendingReleaseIds.has(collaborator.id) &&
          collaborator.forms.includes(formId) &&
          (!needsQualification || collaborator.instructorForms.includes(formId)))
        .map((collaborator) => collaborator.id);
      this.instructorIdsByForm.set(formId, candidateIds);
    }
    let selected: Collaborator | undefined;
    for (const id of candidateIds) {
      if (id === studentId || (this.teachingCounts.get(id) ?? 0) >= this.capacity) continue;
      const collaborator = this.collaboratorsById.get(id);
      if (!collaborator) continue;
      if (
        !selected ||
        compareInstructorTeachingPriority(
          collaborator,
          selected,
          this.teachingCounts,
          this.courseXUnlocked,
        ) < 0
      ) selected = collaborator;
    }
    return selected;
  }

  startAgonistCourse(
    personId: string,
    instructorId: string,
  ): TrainingStartResult | undefined {
    const arenaLevel = this.state.upgrades["technical-arena"] ?? 0;
    const agonistCourseUnlocked = isAgonistCourseUnlocked(this.state.upgrades);
    if (
      arenaLevel < 1 ||
      !this.state.unlocks.forms ||
      isSummerBreak(this.state.school.currentMonth)
    ) return undefined;

    const collaborator = this.collaboratorsById.get(personId);
    const possibleMember = this.contactsById.get(personId);
    const member = possibleMember?.status === "enrolled" &&
        !this.collaboratorContactIds.has(possibleMember.id)
      ? possibleMember
      : undefined;
    const student = collaborator ?? member;
    const collaboratorContact = collaborator
      ? this.contactsById.get(collaborator.contactId)
      : undefined;
    const athleteContact = collaboratorContact?.status === "enrolled"
      ? collaboratorContact
      : member;
    const instructor = this.collaboratorsById.get(instructorId);
    const usedAnnualSlots = student
      ? getFormTrainingCount(student, this.trainingYear)
      : 0;
    const remainingAnnualSlots = this.annualTrainingLimit - usedAnnualSlots;
    const cost = getAgonistCourseCost(this.state);
    const agonistCourseGrantsStats = agonistCourseUnlocked;
    if (
      !student ||
      !athleteContact ||
      !instructor ||
      instructor.id === personId ||
      instructor.assignment !== "instructor" ||
      this.pendingReleaseIds.has(instructor.id) ||
      (collaborator ? this.pendingReleaseIds.has(collaborator.id) : false) ||
      (this.courseXUnlocked && needsCourseXRecovery(student.forms)) ||
      student.training ||
      remainingAnnualSlots <= 0 ||
      student.lastAgonistCourseYear === this.trainingYear ||
      (this.teachingCounts.get(instructor.id) ?? 0) >= this.capacity ||
      this.spendable() < cost
    ) return undefined;

    const requiredSwords = getAgonistCourseRequiredSwords(student.forms);
    const reservedEquipment = reserveSwords(this.equipment, requiredSwords);
    if (!reservedEquipment) {
      const training: FormTraining = {
        formId: AGONIST_COURSE_ID,
        startedAt: this.now,
        completesAt: this.now,
        status: "waitingForEquipment",
        requestedInstructorId: instructor.id,
        equipmentUsed: requiredSwords,
        wearPerSword: GAME_CONFIG.equipmentLoadPerAgonistCourse,
        agonistCourseGrantsStats,
      };
      if (member) this.updateContact({ ...member, training });
      if (collaborator) this.updateCollaborator({ ...collaborator, training });
      return { training };
    }

    const baseDuration = agonistCourseUnlocked
      ? GAME_CONFIG.agonistCourseDurationMs
      : getTechnicalArenaDurationMs(arenaLevel);
    const trainingSpeed = getInstructorWorkRate(this.state, instructor);
    const training = scheduleTraining(
      this.state,
      personId,
      this.now,
      baseDuration / trainingSpeed,
      {
        formId: AGONIST_COURSE_ID,
        instructorId: instructor.id,
        status: "running",
        equipmentUsed: requiredSwords,
        wearPerSword: GAME_CONFIG.equipmentLoadPerAgonistCourse,
        agonistCourseSlotsConsumed: remainingAnnualSlots,
        agonistCourseGrantsStats,
        trainingTrack: "agonist",
        trainingPhase: "agonist",
      },
    );
    this.equipment = reservedEquipment;
    this.school = payForTraining(this.school, cost, student, training, true);
    this.updateContact({
      ...athleteContact,
      training: collaborator ? athleteContact.training : training,
      lastFormTrainingYear: collaborator
        ? athleteContact.lastFormTrainingYear
        : this.trainingYear,
      formTrainingYearCount: collaborator
        ? athleteContact.formTrainingYearCount
        : this.annualTrainingLimit,
      lastAgonistCourseYear: this.trainingYear,
    });
    if (collaborator) {
      this.updateCollaborator({
        ...collaborator,
        training,
        lastFormTrainingYear: this.trainingYear,
        formTrainingYearCount: this.annualTrainingLimit,
        lastAgonistCourseYear: this.trainingYear,
      });
    }
    this.refreshDurationsOnCommit = true;
    return { training };
  }

  startFormTraining(
    personId: string,
    formId: FormId,
    mode: FormTrainingStartMode = "standard",
  ): TrainingStartResult | undefined {
    if (!this.state.unlocks.forms) return undefined;
    const collaborator = this.collaboratorsById.get(personId);
    if (collaborator && this.pendingReleaseIds.has(collaborator.id)) {
      return undefined;
    }
    const candidateForms = collaborator?.forms ?? this.contactsById.get(personId)?.forms ?? [];
    if (
      (!this.courseXUnlocked && formId === "course-x") ||
      (
        this.courseXUnlocked &&
        needsCourseXRecovery(candidateForms) &&
        formId !== "course-x"
      )
    ) return undefined;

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
    if (
      isSummerBreak(this.state.school.currentMonth) &&
      !canTrainAsInstructorInSummer
    ) return undefined;

    const possibleMember = this.contactsById.get(personId);
    const member = possibleMember?.status === "enrolled" &&
        !this.collaboratorContactIds.has(possibleMember.id)
      ? possibleMember
      : undefined;
    const student = collaborator ?? member;
    const definition = getFormDefinition(formId);
    if (qualificationOnly && collaborator && definition) {
      const qualificationCost = getQualifyingCourseCost(
        this.state,
        getInstructorQualificationCost(definition.cost),
        formId,
        this.scholarshipAvailable,
      );
      if (collaborator.instructorCourse || this.spendable() < qualificationCost) return undefined;
      const training = scheduleTraining(
        this.state,
        collaborator.id,
        this.now,
        getInstructorQualificationDuration(definition.durationMs) /
          getInstructorWorkRate(this.state, collaborator),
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
      this.school = payForTraining(this.school, qualificationCost, collaborator, training, true);
      this.scholarshipAvailable = false;
      this.updateCollaborator({ ...collaborator, instructorCourse: training });
      return { training };
    }

    const instructorSelf = collaborator?.assignment === "instructor";
    const instructor = !instructorSelf || !isSummerBreak(this.state.school.currentMonth)
      ? this.selectAvailableInstructor(formId, personId)
      : undefined;
    const instructorTrack = Boolean(
      !studentOnly &&
      instructorSelf && !instructor && hasOwnInstructorCourse(formId),
    );
    const scholarship = instructorTrack && this.scholarshipAvailable;
    const trainingCost = instructorTrack
      ? getQualifyingCourseCost(
          this.state,
          getInstructorFormCost(definition?.cost ?? 0),
          formId,
          scholarship,
        )
      : instructor
        ? getStudentFormCost(definition?.cost ?? 0)
        : definition?.cost ?? 0;
    const branchCapacity = this.unrestrictedFormBranches
      ? 3
      : collaborator?.assignment === "instructor"
        ? Math.min(3, 1 + getInstructorBranchCapacityBonus(this.state.upgrades))
        : undefined;
    const instructorLearnedBranches = new Set(
      collaborator?.forms.flatMap((learnedFormId) => {
        const branch = getFormDefinition(learnedFormId)?.branch;
        return branch ? [branch] : [];
      }) ?? [],
    );
    const initialBranchCompatible = this.unrestrictedFormBranches ||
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
        this.trainingYear,
        branchCapacity,
        !this.unrestrictedFormBranches && collaborator?.assignment !== "instructor",
        this.annualTrainingLimit,
        this.courseXUnlocked,
      ) ||
      !initialBranchCompatible ||
      this.spendable() < trainingCost
    ) return undefined;

    const { reservedEquipment, equipmentUsed, wearPerSword } = reserveFormSwords(
      this.equipment, definition, scholarship,
    );
    if (!reservedEquipment) {
      const training: FormTraining = {
        formId,
        startedAt: this.now,
        completesAt: this.now,
        status: "waitingForEquipment",
        requestedInstructorId: instructor?.id,
        equipmentUsed,
        wearPerSword,
        trainingTrack: studentOnly ? "athlete" : undefined,
      };
      if (member) this.updateContact({ ...member, training });
      if (collaborator) this.updateCollaborator({ ...collaborator, training });
      return { training };
    }

    const trainingInstructor = instructor ?? (instructorTrack ? collaborator : undefined);
    const instructorTeachingSpeed = instructor
      ? 1 + getUpgradeEffectTotal(this.state.upgrades, "instructorTeachingSpeed")
      : 1;
    const trainingSpeed = trainingInstructor
      ? getInstructorWorkRate(this.state, trainingInstructor) * instructorTeachingSpeed
      : 1;
    const training = scheduleTraining(
      this.state,
      personId,
      this.now,
      definition.durationMs / trainingSpeed,
      {
        formId,
        instructorId: instructor?.id,
        status: "running",
        equipmentUsed,
        wearPerSword,
        includesInstructorCertification: instructorTrack || undefined,
        trainingTrack: instructorTrack ? "combined-instructor" : "athlete",
        trainingPhase: "athlete",
      },
    );
    const formTrainingYearCount = getFormTrainingCount(student, this.trainingYear) + 1;
    if (instructorTrack) this.scholarshipAvailable = false;
    this.equipment = reservedEquipment;
    this.school = payForTraining(this.school, trainingCost, student, training, true);
    if (member) {
      this.updateContact({
        ...member,
        training,
        lastFormTrainingYear: this.trainingYear,
        formTrainingYearCount,
      });
    }
    if (collaborator) {
      this.updateCollaborator({
        ...collaborator,
        training,
        lastFormTrainingYear: this.trainingYear,
        formTrainingYearCount,
      });
    }
    this.refreshDurationsOnCommit = true;
    return { training };
  }

  commit(): GameState {
    if (!this.changed) return this.state;
    const contacts = this.changedContactIds.size > 0
      ? this.state.contacts.map((contact) =>
          this.changedContactIds.has(contact.id)
            ? this.contactsById.get(contact.id) ?? contact
            : contact
        )
      : this.state.contacts;
    const collaborators = this.changedCollaboratorIds.size > 0
      ? this.state.collaborators.map((collaborator) =>
          this.changedCollaboratorIds.has(collaborator.id)
            ? this.collaboratorsById.get(collaborator.id) ?? collaborator
            : collaborator
        )
      : this.state.collaborators;
    const nextState: GameState = {
      ...this.state,
      school: this.school,
      equipment: this.equipment,
      contacts,
      collaborators,
    };
    return this.refreshDurationsOnCommit
      ? refreshTrainingDurations(nextState, this.now)
      : nextState;
  }
}

export function createTrainingStartPlan(
  state: GameState,
  now: number,
  teachingCounts: Map<string, number> = new Map(
    getInstructorTeachingCounts(state.contacts, state.collaborators),
  ),
): TrainingStartPlan {
  return new BatchedTrainingStartPlan(state, now, teachingCounts);
}
