import { getReptileOrdinaryShare } from "./reptileSectors";
import {
  FORM_DEFINITIONS,
  canTrainForm,
  getInstructorAthleticPreparationProductivity,
  getCollaboratorProductivity,
  getFormDefinition,
  getFormTrainingCount,
  getStudentFormCost,
  isInstructorForm,
  needsCourseXRecovery,
} from "../content/forms";
import {
  areAllFormBranchesUnlocked,
  getInstructorStudentBranchCapacity,
  getAnnualFormTrainingLimit,
  getEquipmentPreparedWorkMaximum,
  getEquipmentSwordRepairWork,
  getInstructorBranchCapacityBonus,
  getUpgradeEffectTotal,
  isAthleticPreparationUnlocked,
  isCourseXUnlocked,
} from "../content/upgrades";
import { getCalendarMonth, getFormTrainingYear, isSummerBreak } from "./calendar";
import { getCollaboratorFallbackProductivity } from "./collaboratorFallback";
import { getInstructorPendingReleaseIds } from "./collaboratorManagement";
import {
  improveRandomAthletes,
  hasAthleticPreparationTarget,
  resolveSocialContentCycles,
} from "./collaboratorAutomationOutcomes";
import { GAME_CONFIG } from "./config";
import { getEmailBuildLength } from "../content/emailBuild";
import { roundCurrency } from "./economy";
import { withFunds } from "./fundsHistory";
import {
  getEquipmentAutomaticRepairTarget,
  getEquipmentAutomaticRepairUnitCost,
  recordSwordRepairs,
  repairEquipment,
  repairLabel,
} from "./equipment";
import { getAthleteImmunityStatus, isAthleteImmuneFromDeparture } from "./athleteImmunity";
import {
  compareAutomaticTeachingStudentPriority,
  getAutomaticTeachingRarityPriority,
  type AutomaticTeachingStudentPriority,
} from "./automaticTeachingPriority";
import { getTeachingPriorityDepartureChance } from "./formulas";
import { getDepartureRiskReduction } from "../content/upgrades";
import { getAthleticPreparationShare } from "./trainingShares";
import {
  compareInstructorTeachingPriority,
  selectActiveEmail,
  selectAthleticPreparationInstructorIds,
  selectInstructorCapacity,
} from "./selectors";
import { getSocialContentCharacters } from "./social";
import { getInstructorTeachingCounts } from "./runtimeIndexes";
import { getAutomaticFormCandidates } from "./formProgression";
import { materializeGroupedMembers } from "./memberGroups";
import { getAgonistCourseCost } from "./trainingFlow";
import {
  applyFlowInput,
  getFlowCap,
  getFlowMultiplier,
  getPerfectPhraseChance,
  getPerfectPhraseLength,
} from "./writingRhythm";
import type {
  TrainingStartPlan,
  TrainingStartPlanFactory,
} from "./trainingStartPlan";
import type {
  FormId,
  GameState,
  InboxMessage,
} from "./types";
import { getReputationMultiplier } from "./reputation";

export interface AutomationFlowDependencies {
  addMessage: (
    state: GameState,
    now: number,
    subject: string,
    preview: string,
    tone?: InboxMessage["tone"],
    category?: NonNullable<InboxMessage["category"]>,
    threadKey?: InboxMessage["threadKey"],
  ) => GameState;
  writeCharacters: (
    state: GameState,
    amount: number,
    now: number,
    source: "manual" | "automation",
  ) => GameState;
  startFormTraining: typeof import("./trainingFlow").startFormTraining;
  startAgonistCourse: typeof import("./trainingFlow").startAgonistCourse;
}

interface AutomaticTeachingNoOp {
  currentMonth: number;
  euros: number;
  instructorTarget: number;
  equipment: GameState["equipment"];
  upgrades: GameState["upgrades"];
  formsUnlocked: boolean;
  tournamentQualification: GameState["tournaments"]["qualification"];
  contacts: Array<{
    id: string;
    status: GameState["contacts"][number]["status"];
    forms: GameState["contacts"][number]["forms"];
    formBranchPreferences: GameState["contacts"][number]["formBranchPreferences"];
    trainingInstructorId?: string;
    trainingTechnicianId?: string;
    trainingFormId?: string;
    lastFormTrainingYear: GameState["contacts"][number]["lastFormTrainingYear"];
    formTrainingYearCount: GameState["contacts"][number]["formTrainingYearCount"];
    lastAgonistCourseYear: GameState["contacts"][number]["lastAgonistCourseYear"];
    favorite: GameState["contacts"][number]["favorite"];
    rarity: GameState["contacts"][number]["rarity"];
    acquiredAt: number;
  }>;
  collaborators: Array<{
    id: string;
    contactId: string;
    assignment: GameState["collaborators"][number]["assignment"];
    forms: GameState["collaborators"][number]["forms"];
    instructorForms: GameState["collaborators"][number]["instructorForms"];
    technicianForms: GameState["collaborators"][number]["technicianForms"];
    formBranchPreferences: GameState["collaborators"][number]["formBranchPreferences"];
    trainingInstructorId?: string;
    trainingTechnicianId?: string;
    trainingFormId?: string;
    lastFormTrainingYear: GameState["collaborators"][number]["lastFormTrainingYear"];
    formTrainingYearCount: GameState["collaborators"][number]["formTrainingYearCount"];
    lastAgonistCourseYear: GameState["collaborators"][number]["lastAgonistCourseYear"];
    rarity: GameState["collaborators"][number]["rarity"];
    specialProfileId: GameState["collaborators"][number]["specialProfileId"];
  }>;
}

const automaticTeachingNoOpCache = new WeakMap<
  GameState["historyArchive"],
  AutomaticTeachingNoOp
>();

function getAutomaticTeachingTrainingSnapshot(
  training: GameState["contacts"][number]["training"],
) {
  return {
    trainingInstructorId: training?.instructorId ?? training?.requestedInstructorId,
    trainingTechnicianId: training?.technicianId,
    trainingFormId: training?.formId,
  };
}

function hasSameAutomaticTeachingContacts(
  cached: AutomaticTeachingNoOp["contacts"],
  current: GameState["contacts"],
): boolean {
  return cached.length === current.length && cached.every((previous, index) => {
    const contact = current[index];
    const training = getAutomaticTeachingTrainingSnapshot(contact.training);
    return previous.id === contact.id &&
      previous.status === contact.status &&
      previous.forms === contact.forms &&
      previous.formBranchPreferences === contact.formBranchPreferences &&
      previous.trainingInstructorId === training.trainingInstructorId &&
      previous.trainingTechnicianId === training.trainingTechnicianId &&
      previous.trainingFormId === training.trainingFormId &&
      previous.lastFormTrainingYear === contact.lastFormTrainingYear &&
      previous.formTrainingYearCount === contact.formTrainingYearCount &&
      previous.lastAgonistCourseYear === contact.lastAgonistCourseYear &&
      previous.favorite === contact.favorite &&
      previous.rarity === contact.rarity &&
      previous.acquiredAt === contact.acquiredAt;
  });
}

function hasSameAutomaticTeachingCollaborators(
  cached: AutomaticTeachingNoOp["collaborators"],
  current: GameState["collaborators"],
): boolean {
  return cached.length === current.length && cached.every((previous, index) => {
    const collaborator = current[index];
    const training = getAutomaticTeachingTrainingSnapshot(collaborator.training);
    return previous.id === collaborator.id &&
      previous.contactId === collaborator.contactId &&
      previous.assignment === collaborator.assignment &&
      previous.forms === collaborator.forms &&
      previous.instructorForms === collaborator.instructorForms &&
      previous.technicianForms === collaborator.technicianForms &&
      previous.formBranchPreferences === collaborator.formBranchPreferences &&
      previous.trainingInstructorId === training.trainingInstructorId &&
      previous.trainingTechnicianId === training.trainingTechnicianId &&
      previous.trainingFormId === training.trainingFormId &&
      previous.lastFormTrainingYear === collaborator.lastFormTrainingYear &&
      previous.formTrainingYearCount === collaborator.formTrainingYearCount &&
      previous.lastAgonistCourseYear === collaborator.lastAgonistCourseYear &&
      previous.rarity === collaborator.rarity &&
      previous.specialProfileId === collaborator.specialProfileId;
  });
}

/** Teaching priority per member object, with the settings it was computed for. */
const memberPriorityCache = new WeakMap<object, {
  key: string;
  qualification: GameState["tournaments"]["qualification"];
  priority: AutomaticTeachingStudentPriority;
}>();

/** Learnable Forms per student object, with the settings they were computed for. */
const learnableFormCandidatesCache = new WeakMap<object, { key: string; forms: FormId[] }>();

export function isAutomaticTeachingKnownIdle(state: GameState): boolean {
  const cached = automaticTeachingNoOpCache.get(state.historyArchive);
  return Boolean(
    cached &&
    cached.currentMonth === state.school.currentMonth &&
    cached.euros === state.school.euros &&
    cached.instructorTarget === state.collaboratorManagement.targets.instructor &&
    cached.equipment === state.equipment &&
    cached.upgrades === state.upgrades &&
    cached.formsUnlocked === state.unlocks.forms &&
    cached.tournamentQualification === state.tournaments.qualification &&
    hasSameAutomaticTeachingContacts(cached.contacts, state.contacts) &&
    hasSameAutomaticTeachingCollaborators(cached.collaborators, state.collaborators)
  );
}

function rememberAutomaticTeachingNoOp(state: GameState): void {
  automaticTeachingNoOpCache.set(state.historyArchive, {
    currentMonth: state.school.currentMonth,
    euros: state.school.euros,
    instructorTarget: state.collaboratorManagement.targets.instructor,
    equipment: state.equipment,
    upgrades: state.upgrades,
    formsUnlocked: state.unlocks.forms,
    tournamentQualification: state.tournaments.qualification,
    contacts: state.contacts.map((contact) => ({
      id: contact.id,
      status: contact.status,
      forms: contact.forms,
      formBranchPreferences: contact.formBranchPreferences,
      ...getAutomaticTeachingTrainingSnapshot(contact.training),
      lastFormTrainingYear: contact.lastFormTrainingYear,
      formTrainingYearCount: contact.formTrainingYearCount,
      lastAgonistCourseYear: contact.lastAgonistCourseYear,
      favorite: contact.favorite,
      rarity: contact.rarity,
      acquiredAt: contact.acquiredAt,
    })),
    collaborators: state.collaborators.map((collaborator) => ({
      id: collaborator.id,
      contactId: collaborator.contactId,
      assignment: collaborator.assignment,
      forms: collaborator.forms,
      instructorForms: collaborator.instructorForms,
      technicianForms: collaborator.technicianForms,
      formBranchPreferences: collaborator.formBranchPreferences,
      ...getAutomaticTeachingTrainingSnapshot(collaborator.training),
      lastFormTrainingYear: collaborator.lastFormTrainingYear,
      formTrainingYearCount: collaborator.formTrainingYearCount,
      lastAgonistCourseYear: collaborator.lastAgonistCourseYear,
      rarity: collaborator.rarity,
      specialProfileId: collaborator.specialProfileId,
    })),
  });
}

function createSequentialTrainingStartPlan(
  state: GameState,
  now: number,
  startFormTraining: AutomationFlowDependencies["startFormTraining"],
  startAgonistCourse: AutomationFlowDependencies["startAgonistCourse"],
): TrainingStartPlan {
  let nextState = state;
  const getStartedTraining = (personId: string) =>
    nextState.collaborators.find((collaborator) => collaborator.id === personId)?.training ??
    nextState.contacts.find((contact) => contact.id === personId)?.training;
  return {
    get availableEuros() {
      return nextState.school.euros;
    },
    startFormTraining(personId, formId) {
      nextState = startFormTraining(nextState, personId, formId, now, "standard", true);
      const training = getStartedTraining(personId);
      return training ? { training } : undefined;
    },
    startAgonistCourse(personId, instructorId) {
      nextState = startAgonistCourse(nextState, personId, instructorId, now, true);
      const training = getStartedTraining(personId);
      return training ? { training } : undefined;
    },
    restartWaitingTraining() {
      return undefined;
    },
    commit() {
      return nextState;
    },
  };
}

export function processAutomation(
  state: GameState,
  now: number,
  _gainMultiplier: number,
  dependencies: AutomationFlowDependencies,
): GameState {
  const elapsedMs = Math.min(1_000, Math.max(0, now - state.automation.lastProcessedAt));
  if (elapsedMs <= 0) return state;

  let writingProductivity = 0;
  let equipmentProductivity = 0;
  for (const collaborator of state.collaborators) {
    if (collaborator.assignment === "writing") {
      writingProductivity += getCollaboratorProductivity(collaborator);
    } else if (collaborator.assignment === "equipment") {
      equipmentProductivity += getCollaboratorProductivity(collaborator);
    }
  }
  // A sector still filling its Reptile bar keeps half its power for the bar.
  writingProductivity *= getReptileOrdinaryShare(state, "writing");
  equipmentProductivity *= getReptileOrdinaryShare(state, "equipment");
  writingProductivity += getCollaboratorFallbackProductivity(state, "writing");
  equipmentProductivity += getCollaboratorFallbackProductivity(state, "equipment");
  const activeEmail = selectActiveEmail(state);
  const wasWriting = activeEmail?.status === "writing";
  const producingSocialContent = state.unlocks.social;
  const hasEditorialWork = wasWriting || producingSocialContent;
  const genericAutomationBonus = getUpgradeEffectTotal(
    state.upgrades,
    "automationMultiplier",
  );
  const editorialAutomationMultiplier = 1 + genericAutomationBonus +
    getUpgradeEffectTotal(state.upgrades, "editorialAutomationMultiplier");

  // Redazione and Social type like the player: each "input" is writingPower characters,
  // they have their own Flusso and roll Frase perfetta with the same upgrades.
  const editorialInputs = hasEditorialWork
    ? (elapsedMs / 1_000) *
      writingProductivity *
      GAME_CONFIG.collaboratorWritingPerSecond *
      editorialAutomationMultiplier
    : 0;
  const flowCap = getFlowCap(state.upgrades);
  // The Redazione has its own Flusso (Andrea, 15/10/2026): it no longer fills the player's bar.
  const teamFlow = flowCap > 1 && editorialInputs > 0
    ? applyFlowInput(
        state.player.editorialFlow,
        now,
        flowCap,
        1,
        editorialInputs,
      )
    : state.player.editorialFlow;
  const generatedWriting = editorialInputs * state.player.writingPower *
    (teamFlow && editorialInputs > 0 ? getFlowMultiplier(teamFlow.meter, flowCap) : 1);
  const emailWorkShare = wasWriting && producingSocialContent
    ? GAME_CONFIG.socialEmailWritingShare
    : wasWriting
      ? 1
      : 0;
  const socialWorkShare = producingSocialContent
    ? wasWriting
      ? GAME_CONFIG.socialContentShareWhileWriting +
        GAME_CONFIG.socialEmailWritingShare *
          getUpgradeEffectTotal(state.upgrades, "socialCopyShare")
      : 1
    : 0;
  const writingTotal = state.automation.writingBuffer + generatedWriting * emailWorkShare;
  const automatedEmailCharacters = wasWriting ? Math.floor(writingTotal) : 0;
  // ponytail: expected value instead of a roll per input, so large teams cost one loop per phrase.
  const phraseBuffer = (state.automation.perfectPhraseBuffer ?? 0) +
    (wasWriting ? editorialInputs * emailWorkShare * getPerfectPhraseChance(state) : 0);
  const perfectPhrases = Math.floor(phraseBuffer);
  let perfectPhraseCharacters = 0;
  let perfectPhrasesWritten = 0;
  for (; activeEmail && perfectPhrasesWritten < perfectPhrases; perfectPhrasesWritten += 1) {
    const length = getPerfectPhraseLength(
      activeEmail,
      activeEmail.revealedCharacters + automatedEmailCharacters + perfectPhraseCharacters,
    );
    if (length <= 0) break;
    perfectPhraseCharacters += length;
  }
  const socialContentCharacters = getSocialContentCharacters(state.upgrades);
  const socialContentTotal = state.automation.socialContentBuffer +
    generatedWriting * socialWorkShare;
  const automatedSocialCharacters = producingSocialContent
    ? Math.max(
        0,
        Math.floor(socialContentTotal) - Math.floor(state.automation.socialContentBuffer),
      )
    : 0;
  const socialCycles = producingSocialContent
    ? Math.floor(socialContentTotal / socialContentCharacters)
    : 0;
  const equipmentRepairTarget = getEquipmentAutomaticRepairTarget(state.equipment);
  const canGenerateEquipmentWork = equipmentRepairTarget === undefined ||
    state.school.euros >= getEquipmentAutomaticRepairUnitCost(equipmentRepairTarget);
  const equipmentAutomationMultiplier = 1 + genericAutomationBonus +
    getUpgradeEffectTotal(state.upgrades, "equipmentAutomationMultiplier");
  const generatedEquipmentWork =
    (elapsedMs / GAME_CONFIG.equipmentRepairIntervalMs) *
    equipmentProductivity *
    equipmentAutomationMultiplier;
  const preparedWorkMaximum = getEquipmentPreparedWorkMaximum(state);
  const currentPreparedWork = Math.min(
    preparedWorkMaximum,
    Math.max(0, state.automation.equipmentPreparedWork ?? 0),
  );
  const equipmentPreparedWork = equipmentRepairTarget === undefined
    ? Math.min(
        preparedWorkMaximum,
        currentPreparedWork + state.automation.equipmentBuffer + generatedEquipmentWork,
      )
    : currentPreparedWork;
  const equipmentBuffer = equipmentRepairTarget === undefined
    ? 0
    : Math.max(0, state.automation.equipmentBuffer) +
      (canGenerateEquipmentWork ? generatedEquipmentWork : 0);

  let nextState: GameState = {
    ...state,
    automation: {
      ...state.automation,
      lastProcessedAt: now,
      writingBuffer: wasWriting
        ? writingTotal - automatedEmailCharacters
        : state.automation.writingBuffer,
      lessonBuffer: state.automation.lessonBuffer,
      socialContentBuffer: producingSocialContent
        ? socialContentTotal - socialCycles * socialContentCharacters
        : state.automation.socialContentBuffer,
      equipmentBuffer,
      equipmentPreparedWork,
      ...(phraseBuffer > 0 ? { perfectPhraseBuffer: phraseBuffer - perfectPhrases } : {}),
    },
    equipment: state.equipment,
    school: state.school,
    player: teamFlow !== state.player.editorialFlow || perfectPhraseCharacters > 0
      ? {
          ...state.player,
          ...(teamFlow ? { editorialFlow: teamFlow } : {}),
          ...(perfectPhraseCharacters > 0
            ? { teamPerfectPhrases: (state.player.teamPerfectPhrases ?? 0) + perfectPhrasesWritten }
            : {}),
        }
      : state.player,
  };

  // Il lavoro avanza: i caratteri oltre la fine passano alla bozza successiva.
  // ponytail: tetto di email per passo; oltre, l'eccedenza si perde (alzarlo se la Redazione lo tocca).
  let emailCharactersLeft = automatedEmailCharacters + perfectPhraseCharacters;
  for (
    let finished = 0;
    emailCharactersLeft > 0 && finished < GAME_CONFIG.maxAutomatedEmailsPerStep;
    finished += 1
  ) {
    const draft = selectActiveEmail(nextState);
    if (draft?.status !== "writing") break;
    const chunk = Math.min(
      emailCharactersLeft,
      getEmailBuildLength(draft) - draft.revealedCharacters,
    );
    nextState = dependencies.writeCharacters(nextState, chunk, now, "automation");
    emailCharactersLeft -= chunk;
  }

  if (automatedSocialCharacters > 0) {
    nextState = {
      ...nextState,
      statistics: {
        ...nextState.statistics,
        automatedCharacters:
          nextState.statistics.automatedCharacters + automatedSocialCharacters,
      },
    };
  }

  if (socialCycles > 0) {
    const outcome = resolveSocialContentCycles(nextState, socialCycles);
    nextState = outcome.state;
  }

  return nextState;
}

export function processAutomaticEquipmentRepair(state: GameState): GameState {
  const preparedWorkMaximum = getEquipmentPreparedWorkMaximum(state);
  const preparedWork = Math.min(
    preparedWorkMaximum,
    Math.max(0, state.automation.equipmentPreparedWork ?? 0),
  );
  const bufferedWork = Math.max(0, state.automation.equipmentBuffer);
  const target = getEquipmentAutomaticRepairTarget(state.equipment);

  if (!target) {
    const nextPreparedWork = Math.min(
      preparedWorkMaximum,
      preparedWork + bufferedWork,
    );
    if (
      nextPreparedWork === state.automation.equipmentPreparedWork &&
      bufferedWork === 0
    ) return state;
    return {
      ...state,
      automation: {
        ...state.automation,
        equipmentPreparedWork: nextPreparedWork,
        equipmentBuffer: 0,
      },
    };
  }

  if (
    preparedWork + bufferedWork <= 0 ||
    state.school.euros < getEquipmentAutomaticRepairUnitCost(target)
  ) {
    return preparedWork === state.automation.equipmentPreparedWork
      ? state
      : {
          ...state,
          automation: {
            ...state.automation,
            equipmentPreparedWork: preparedWork,
          },
        };
  }

  const availableWork = preparedWork + bufferedWork;
  const repaired = repairEquipment(
    state.equipment,
    availableWork,
    state.school.euros,
    getEquipmentSwordRepairWork(state.upgrades),
    true,
  );
  // Lavoro insufficiente per anche una sola riparazione: restituire lo stesso
  // stato evita che il tick scambi un oggetto nuovo per progresso e resti
  // fermo sullo stesso istante (il lavoro non maturerebbe mai).
  if (repaired.eurosSpent === 0) return state;
  const consumedWork = Math.max(0, availableWork - repaired.remainingWork);
  const remainingPreparedWork = Math.max(0, preparedWork - consumedWork);
  const remainingBufferedWork = Math.max(
    0,
    repaired.remainingWork - remainingPreparedWork,
  );
  const stillDamaged = getEquipmentAutomaticRepairTarget(repaired.equipment) !== undefined;
  const nextPreparedWork = stillDamaged
    ? remainingPreparedWork
    : Math.min(preparedWorkMaximum, repaired.remainingWork);
  const nextBufferedWork = stillDamaged ? remainingBufferedWork : 0;

  return {
    ...state,
    automation: {
      ...state.automation,
      equipmentPreparedWork: nextPreparedWork,
      equipmentBuffer: nextBufferedWork,
    },
    equipment: repaired.equipment,
    statistics: recordSwordRepairs(state.statistics, repaired.repairedSwords),
    school: withFunds(
      state.school,
      roundCurrency(state.school.euros - repaired.eurosSpent),
      repairLabel(repaired.repairedSwords, repaired.repairedWear),
      { automatic: true },
    ),
  };
}

/**
 * Ultima priorità degli Istruttori. Viene eseguita dopo l'assegnazione
 * automatica di Forme e Corso Agonisti, così un collaboratore contribuisce
 * soltanto se non sta insegnando e non è in formazione personale.
 */
function getAvailableAthleticPreparationInstructors(state: GameState) {
  const activeInstructorIds = selectAthleticPreparationInstructorIds(state);
  return state.collaborators.filter(
    (collaborator) => activeInstructorIds.has(collaborator.id),
  );
}

export function hasActiveInstructorAthleticPreparation(state: GameState): boolean {
  return selectAthleticPreparationInstructorIds(state).size > 0;
}

export function processInstructorAthleticPreparation(
  state: GameState,
  elapsedMs: number,
): GameState {
  const safeElapsedMs = Math.min(1_000, Math.max(0, elapsedMs));
  const hasEligibleAthletes = hasAthleticPreparationTarget(state.contacts, state.school.currentMonth);
  if (!hasEligibleAthletes) {
    return state.automation.lessonBuffer === 0
      ? state
      : {
          ...state,
          automation: { ...state.automation, lessonBuffer: 0 },
        };
  }
  if (safeElapsedMs <= 0 || !isAthleticPreparationUnlocked(state.upgrades)) return state;
  // In July and August it goes on, slower: free instructors keep the athletes moving.
  const intervalMs = isSummerBreak(state.school.currentMonth)
    ? GAME_CONFIG.lessonImprovementSummerIntervalMs
    : GAME_CONFIG.lessonImprovementIntervalMs;

  const availableInstructors = getAvailableAthleticPreparationInstructors(state);
  if (availableInstructors.length === 0) return state;

  const productivity = availableInstructors.reduce(
    (total, collaborator) =>
      total + getInstructorAthleticPreparationProductivity(collaborator) *
        getAthleticPreparationShare(state, collaborator.id),
    0,
  );
  const automationMultiplier =
    1 + getUpgradeEffectTotal(state.upgrades, "automationMultiplier");
  const preparationMultiplier =
    (1 + getUpgradeEffectTotal(state.upgrades, "athleticPreparationPower")) *
    getReputationMultiplier(state, "genetics");
  const total = state.automation.lessonBuffer +
    (safeElapsedMs / intervalMs) *
      productivity *
      automationMultiplier *
      preparationMultiplier;
  const requestedImprovements = Math.floor(total);
  if (requestedImprovements <= 0) {
    return {
      ...state,
      automation: {
        ...state.automation,
        lessonBuffer: total,
      },
    };
  }

  const improved = improveRandomAthletes(state, requestedImprovements);
  return {
    ...improved.state,
    automation: {
      ...improved.state.automation,
      lessonBuffer: total - improved.improvements,
    },
  };
}

/**
 * Fase 7.5: grouped members fill the free course places, least trained first, so the
 * planner below sees them as people. The ones left without a course are grouped again.
 */
function materializeMembersForCourses(state: GameState, now: number): GameState {
  if (!state.memberGroups?.length) return state;
  const capacity = selectInstructorCapacity(state);
  const loads = getInstructorTeachingCounts(state.contacts, state.collaborators);
  let freePlaces = 0;
  for (const collaborator of state.collaborators) {
    if (collaborator.assignment !== "instructor") continue;
    freePlaces += Math.max(0, capacity - (loads.get(collaborator.id) ?? 0));
  }
  const trainingYear = getFormTrainingYear(state.school.currentMonth);
  const annualLimit = getAnnualFormTrainingLimit(state.upgrades);
  const courseXUnlocked = isCourseXUnlocked(state.upgrades);
  const unrestricted = areAllFormBranchesUnlocked(state.upgrades);
  return materializeGroupedMembers(
    state,
    freePlaces,
    now,
    (left, right) => left.forms.length - right.forms.length,
    (group) => getFormTrainingCount(group, trainingYear) < annualLimit &&
      getAutomaticFormCandidates(group, courseXUnlocked, unrestricted).length > 0,
  );
}

/**
 * Every automatic start below needs an Istruttore with a free place, except the
 * Corso X recovery of an Istruttore, who can study it on his own. Without either
 * the full pass ends with the same state: skip it (half of the engine time in big
 * schools, most ticks have no free place).
 */
function canStartAnyAutomaticCourse(
  state: GameState,
  pendingReleaseIds: ReadonlySet<string>,
): boolean {
  const capacity = selectInstructorCapacity(state);
  const loads = getInstructorTeachingCounts(state.contacts, state.collaborators);
  for (const collaborator of state.collaborators) {
    if (
      collaborator.assignment === "instructor" &&
      (loads.get(collaborator.id) ?? 0) < capacity
    ) return true;
  }
  if (!isCourseXUnlocked(state.upgrades)) return false;
  const trainingYear = getFormTrainingYear(state.school.currentMonth);
  const annualLimit = getAnnualFormTrainingLimit(state.upgrades);
  return state.collaborators.some((collaborator) =>
    collaborator.assignment === "instructor" &&
    !collaborator.training &&
    !pendingReleaseIds.has(collaborator.id) &&
    getFormTrainingCount(collaborator, trainingYear) < annualLimit &&
    needsCourseXRecovery(collaborator.forms)
  );
}

export function processAutomaticTeaching(
  initialState: GameState,
  now: number,
  startFormTraining: AutomationFlowDependencies["startFormTraining"],
  startAgonistCourse: AutomationFlowDependencies["startAgonistCourse"] = (currentState) =>
    currentState,
  createTrainingPlan?: TrainingStartPlanFactory,
): GameState {
  let state = initialState;
  if (!state.automation.autoTeachingEnabled) return state;
  if (!state.unlocks.forms || isSummerBreak(state.school.currentMonth)) return state;
  if (isAutomaticTeachingKnownIdle(state)) return state;
  const pendingReleaseIds = getInstructorPendingReleaseIds(state);
  const hasAutomaticInstructor = state.collaborators.some((collaborator) =>
    collaborator.assignment === "instructor" &&
    !pendingReleaseIds.has(collaborator.id)
  );
  if (!hasAutomaticInstructor || !canStartAnyAutomaticCourse(state, pendingReleaseIds)) {
    rememberAutomaticTeachingNoOp(state);
    return state;
  }
  state = materializeMembersForCourses(state, now);
  const trainingYear = getFormTrainingYear(state.school.currentMonth);
  const annualTrainingLimit = getAnnualFormTrainingLimit(state.upgrades);
  const courseXUnlocked = isCourseXUnlocked(state.upgrades);
  const unrestrictedFormBranches = areAllFormBranchesUnlocked(state.upgrades);
  const collaboratorContactIds = new Set(
    state.collaborators.map((collaborator) => collaborator.contactId),
  );
  const students = [
    ...state.contacts.filter((contact) =>
      contact.status === "enrolled" &&
      !collaboratorContactIds.has(contact.id) &&
      !contact.training &&
      getFormTrainingCount(contact, trainingYear) < annualTrainingLimit
    ),
    ...state.collaborators.filter((collaborator) =>
      !collaborator.training &&
      !pendingReleaseIds.has(collaborator.id) &&
      getFormTrainingCount(collaborator, trainingYear) < annualTrainingLimit
    ),
  ];
  const favoriteContactIds = new Set(
    state.contacts.flatMap((contact) => contact.favorite ? [contact.id] : []),
  );
  // Tappa del Consiglio delle Onde (12/10/2026, first school, from the first Scolastico
  // to the Consiglio): Ultra Rari go first for F1, F2 and Corso Y, as if they were favorites.
  const councilTappa = state.network.schoolCount === 0 &&
    state.tournaments.firstSchoolTournamentMonth !== undefined &&
    !state.collaboratorManagement.aggregateViewUnlocked;
  // Only collaborators need their contact (their priority reads it), so the index
  // covers them alone and is built the first time one is asked for.
  let collaboratorContacts: Map<string, GameState["contacts"][number]> | undefined;
  const collaboratorContact = (contactId: string) => (collaboratorContacts ??= new Map(
    state.contacts.flatMap((contact) => collaboratorContactIds.has(contact.id) ? [[contact.id, contact] as const] : []),
  )).get(contactId);
  const capacity = selectInstructorCapacity(state);
  const instructorLoads = new Map(
    getInstructorTeachingCounts(state.contacts, state.collaborators),
  );
  const trainingPlan = createTrainingPlan
    ? createTrainingPlan(state, now, instructorLoads)
    : createSequentialTrainingStartPlan(
        state,
        now,
        startFormTraining,
        startAgonistCourse,
      );
  const instructorsByForm = new Map<FormId, GameState["collaborators"]>();
  for (const instructor of state.collaborators) {
    if (
      instructor.assignment !== "instructor" ||
      pendingReleaseIds.has(instructor.id)
    ) continue;
    for (const formId of instructor.forms) {
      if (isInstructorForm(formId) && !instructor.instructorForms.includes(formId)) continue;
      const instructors = instructorsByForm.get(formId);
      if (instructors) instructors.push(instructor);
      else instructorsByForm.set(formId, [instructor]);
    }
  }
  const instructorBranchCapacity = getInstructorStudentBranchCapacity(state.upgrades);
  // 14/10/2026: the per-student lists are computed only for the students a pass looks
  // at (in a big school thousands wait and a handful of places are free). Each list
  // is read from the state at the start of the step, as before, so it is the same list.
  const perStudent = <T>(compute: (student: (typeof students)[number]) => T) => {
    const cache = new Map<string, T>();
    return (student: (typeof students)[number]) => {
      let value = cache.get(student.id);
      if (value === undefined) {
        value = compute(student);
        cache.set(student.id, value);
      }
      return value;
    };
  };
  // Already cached by the student's Forme (formProgression.ts).
  const automaticFormCandidatesOf = (student: (typeof students)[number]) => getAutomaticFormCandidates(
    student,
    courseXUnlocked,
    unrestrictedFormBranches,
    instructorBranchCapacity,
  );
  // Forms the student could learn this year, with or without a free Istruttore now.
  // They depend only on the student (an unchanged object between steps) and on the
  // settings in `learnableKey`, so they are kept across steps (14/10/2026).
  const learnableKey = `${courseXUnlocked}|${unrestrictedFormBranches}|${instructorBranchCapacity}|${trainingYear}|${annualTrainingLimit}`;
  const learnableFormCandidatesOf = (student: (typeof students)[number]) => {
    const cached = learnableFormCandidatesCache.get(student);
    if (cached?.key === learnableKey) return cached.forms;
    const forms = computeLearnable(student);
    learnableFormCandidatesCache.set(student, { key: learnableKey, forms });
    return forms;
  };
  const computeLearnable = (student: (typeof students)[number]) =>
    automaticFormCandidatesOf(student).filter((formId) => {
      const definition = getFormDefinition(formId);
      return Boolean(
        definition &&
        canTrainForm(
          student,
          definition,
          trainingYear,
          unrestrictedFormBranches
            ? 3
            : "assignment" in student && student.assignment === "instructor"
              ? instructorBranchCapacity
              : undefined,
          !unrestrictedFormBranches &&
            !("assignment" in student && student.assignment === "instructor"),
          annualTrainingLimit,
          courseXUnlocked,
        )
      );
    });
  const qualifiedFormCandidatesOf = perStudent((student) =>
    learnableFormCandidatesOf(student).filter((formId) =>
      instructorsByForm.get(formId)?.some((instructor) => instructor.id !== student.id)
    ));
  let instructorsWithAvailablePersonalForms: Set<string> | undefined;
  const hasAvailablePersonalForms = (studentId: string) => (instructorsWithAvailablePersonalForms ??= new Set(
    state.collaborators.filter((collaborator) => {
      if (
        collaborator.assignment !== "instructor" ||
        pendingReleaseIds.has(collaborator.id)
      ) return false;
      const branchCapacity = unrestrictedFormBranches
        ? 3
        : Math.min(3, 1 + getInstructorBranchCapacityBonus(state.upgrades));
      return FORM_DEFINITIONS.some((definition) => canTrainForm(
        collaborator,
        definition,
        trainingYear,
        branchCapacity,
        false,
        annualTrainingLimit,
        courseXUnlocked,
      ));
    }).map((collaborator) => collaborator.id),
  )).has(studentId);
  const automaticFormOrder: FormId[] = [
    "form-1",
    "course-x",
    "form-2",
    "course-y",
    "form-3-long",
    "form-3-staff",
    "form-3-double",
    "form-4-long",
    "form-4-staff",
    "form-4-double",
    "form-5-long",
    "form-5-staff",
    "form-5-double",
    "form-6",
    "form-7",
  ];
  const automaticFormPriority = new Map(
    automaticFormOrder.map((formId, index) => [formId, index]),
  );
  // Position in the original list, the last tie-break; built only when a pass needs it.
  let originalOrder: Map<string, number> | undefined;
  const originalIndex = (id: string) =>
    (originalOrder ??= new Map(students.map((student, index) => [student.id, index]))).get(id)!;
  const departureRiskReduction = getDepartureRiskReduction(state.upgrades);
  // Forms with a Tecnico able to hold a Corso Istruttori (assigned as Istruttore).
  const technicianForms = new Set(state.collaborators.flatMap((collaborator) =>
    collaborator.assignment === "instructor" ? collaborator.technicianForms ?? [] : []
  ));
  // Priorities are computed only for the students a pass can act on (14/10/2026: in
  // big schools most of them can start nothing this step). The order is the same:
  // each pass sorts its own students with the same total order.
  const priorityCache = new Map<string, ReturnType<typeof computeStudentPriority>>();
  const computeStudentPriority = (student: (typeof students)[number]) => {
    const contact = "acquiredAt" in student
      ? student
      : collaboratorContact(student.contactId);
    const immunity = contact
      ? getAthleteImmunityStatus(
        {
          currentMonth: state.school.currentMonth,
          tournamentQualification: state.tournaments.qualification,
        },
        contact,
        student,
        !("acquiredAt" in student),
      )
      : undefined;
    const rarityPriority = getAutomaticTeachingRarityPriority(student);
    // 13/10/2026: rarity counts as Forms missing (Raro 1, Ultra Raro 2). Leggendari
    // are always collaborators and immune, so they never get here.
    const departureRisk = contact &&
      !isAthleteImmuneFromDeparture(immunity!, "annual-rollout")
      ? getTeachingPriorityDepartureChance(
        student.forms,
        rarityPriority,
        departureRiskReduction,
      )
      : 0;
    const candidate = automaticFormCandidatesOf(student)[0];
    const councilPriority = councilTappa && student.rarity === "ultra-rare" &&
      (candidate === "form-1" || candidate === "form-2" || candidate === "course-y");
    return {
      departureRisk,
      isFavorite: councilPriority || ("acquiredAt" in student
        ? student.favorite === true
        : favoriteContactIds.has(student.contactId)),
      rarityPriority,
      collaboratorPriority: "acquiredAt" in student
        ? 0
        : student.assignment !== "instructor"
          ? 1
          : candidate && technicianForms.has(candidate as FormId) ? 3 : 2,
      formPriority: candidate
        ? automaticFormPriority.get(candidate) ?? Number.MAX_SAFE_INTEGER
        : Number.MAX_SAFE_INTEGER,
      acquiredAt: contact?.acquiredAt ?? 0,
      originalOrder: originalIndex(student.id),
    };
  };
  // A member's priority depends only on the member (an unchanged object between
  // steps) and on the settings in `priorityKey`, so it is kept across steps; only its
  // position in today's list is set again (14/10/2026). Collaborators read their
  // contact and the favorites, so they are computed every time.
  const priorityKey = `${state.school.currentMonth}|${departureRiskReduction}|${councilTappa}|${courseXUnlocked}|${unrestrictedFormBranches}|${instructorBranchCapacity}`;
  const priorityOf = (student: (typeof students)[number]) => {
    let priority = priorityCache.get(student.id);
    if (!priority) {
      if ("acquiredAt" in student) {
        const kept = memberPriorityCache.get(student);
        if (kept?.key === priorityKey && kept.qualification === state.tournaments.qualification) {
          priority = { ...kept.priority, originalOrder: originalIndex(student.id) };
        } else {
          priority = computeStudentPriority(student);
          memberPriorityCache.set(student, { key: priorityKey, qualification: state.tournaments.qualification, priority });
        }
      } else {
        priority = computeStudentPriority(student);
      }
      priorityCache.set(student.id, priority);
    }
    return priority;
  };
  const sortByPriority = (list: typeof students) => list.sort((left, right) =>
    compareAutomaticTeachingStudentPriority(priorityOf(left), priorityOf(right)));

  const startedStudentIds = new Set<string>();
  const rememberStartedTraining = (
    studentId: string,
    started: ReturnType<TrainingStartPlan["startFormTraining"]>,
  ): boolean => {
    if (!started) return false;
    startedStudentIds.add(studentId);
    const instructorId = started.training.instructorId ??
      started.training.requestedInstructorId;
    if (instructorId) {
      instructorLoads.set(instructorId, (instructorLoads.get(instructorId) ?? 0) + 1);
    }
    return true;
  };

  // Prima vengono tentate tutte le Forme, nell'ordine degli allievi.
  // Arena Tecnica e Corso Agonisti usano soltanto la capienza rimasta.
  const agonistCourseCost = getAgonistCourseCost(state);
  // 13/10/2026: who can still learn a Forma this year waits until April for the
  // Corso Agonisti; without learnable Forme it is open from September.
  const calendarMonth = getCalendarMonth(state.school.currentMonth);
  const formsComeFirst = calendarMonth >= 9 || calendarMonth < 4;
  const needsCourseXCourse = (student: (typeof students)[number]) =>
    courseXUnlocked &&
    needsCourseXRecovery(student.forms) &&
    !("acquiredAt" in student) &&
    student.assignment === "instructor";
  // Pass 1 can act only on who must recover Corso X or has a qualified Forma with a
  // free Istruttore and the funds for it. During the pass loads only grow and funds
  // only shrink, so who cannot start at the beginning cannot start later either:
  // leaving them out changes nothing but the work (14/10/2026).
  const isFree = (instructor: GameState["collaborators"][number]) =>
    (instructorLoads.get(instructor.id) ?? 0) < capacity;
  // Who can still start a Forma now, with today's loads and funds.
  const canActNow = () => {
    const euros = trainingPlan.availableEuros;
    // Per Forma: how many Istruttori are free and the first of them (a student can
    // be an Istruttore himself, and cannot teach himself).
    const free = new Map<FormId, { count: number; firstId: string }>();
    for (const [formId, instructors] of instructorsByForm) {
      for (const instructor of instructors) {
        if (!isFree(instructor)) continue;
        const entry = free.get(formId);
        if (entry) entry.count += 1;
        else free.set(formId, { count: 1, firstId: instructor.id });
      }
    }
    return (student: (typeof students)[number]) =>
      needsCourseXCourse(student) || (
        automaticFormCandidatesOf(student).some((formId) => free.has(formId)) &&
        qualifiedFormCandidatesOf(student).some((formId) => {
          const definition = getFormDefinition(formId);
          const entry = free.get(formId);
          return Boolean(
            definition &&
            entry &&
            (entry.count > 1 || entry.firstId !== student.id) &&
            euros >= getStudentFormCost(definition.cost)
          );
        })
      );
  };
  // Loads only grow during the pass: per Forma, the instructors before `firstFree`
  // are full for good, so the search starts there (same instructor as a full scan).
  const firstFree = new Map<FormId, number>();
  const findFreeInstructor = (formId: FormId, studentId: string) => {
    const instructors = instructorsByForm.get(formId);
    if (!instructors) return undefined;
    let index = firstFree.get(formId) ?? 0;
    while (index < instructors.length && (instructorLoads.get(instructors[index].id) ?? 0) >= capacity) {
      index += 1;
    }
    firstFree.set(formId, index);
    for (let candidate = index; candidate < instructors.length; candidate += 1) {
      const available = instructors[candidate];
      if (available.id !== studentId && (instructorLoads.get(available.id) ?? 0) < capacity) return available;
    }
    return undefined;
  };
  /** The body of pass 1 for one student; true when a course started. */
  const startFormFor = (student: (typeof students)[number]): boolean => {
    const qualifiedCandidates = qualifiedFormCandidatesOf(student);
    const candidate = qualifiedCandidates.find((formId) => {
      const definition = getFormDefinition(formId);
      const instructor = findFreeInstructor(formId, student.id);
      return Boolean(
        definition &&
        instructor &&
        (
          trainingPlan.availableEuros >= getStudentFormCost(definition.cost)
        )
      );
    });
    if (candidate) {
      const started = trainingPlan.startFormTraining(student.id, candidate);
      return started ? rememberStartedTraining(student.id, started) : false;
    }
    if (needsCourseXCourse(student)) {
      return rememberStartedTraining(student.id, trainingPlan.startFormTraining(student.id, "course-x"));
    }
    return false;
  };
  // Pass 1, students in priority order (14/10/2026, same order and same courses as a
  // full sort). They come out of a heap, so nobody sorts everyone. Loads only grow and
  // funds only shrink, so who cannot start now cannot start later in this pass: each
  // student is checked when their turn comes, against the state after the last start
  // (20/10/2026: filtering the whole pool after every start was a sixth of the motore
  // with a thousand Istruttori). If someone who can start starts nothing, the rest of
  // those who can still start are walked in order, as before.
  const heap = students.filter(canActNow()).map((student) => ({ student, priority: priorityOf(student) }));
  const first = (left: number, right: number) =>
    compareAutomaticTeachingStudentPriority(heap[left].priority, heap[right].priority) < 0;
  const siftDown = (from: number) => {
    for (let index = from; ;) {
      const left = index * 2 + 1;
      let best = index;
      if (left < heap.length && first(left, best)) best = left;
      if (left + 1 < heap.length && first(left + 1, best)) best = left + 1;
      if (best === index) return;
      [heap[index], heap[best]] = [heap[best], heap[index]];
      index = best;
    }
  };
  const pop = () => {
    const top = heap[0];
    const last = heap.pop()!;
    if (heap.length > 0) {
      heap[0] = last;
      siftDown(0);
    }
    return top.student;
  };
  for (let index = Math.floor(heap.length / 2) - 1; index >= 0; index -= 1) siftDown(index);
  let canAct = canActNow();
  while (heap.length > 0) {
    const student = pop();
    if (!canAct(student)) continue;
    if (startFormFor(student)) {
      canAct = canActNow();
      continue;
    }
    const ordered: typeof students = [];
    while (heap.length > 0) {
      const next = pop();
      if (canAct(next)) ordered.push(next);
    }
    for (const next of ordered) startFormFor(next);
  }
  // Pass 2 (Arena Tecnica / Corso Agonisti): the students the old loop skipped are
  // left out before sorting, so the order of the others does not change.
  // Without funds or a free Istruttore the loop below would stop at its first student.
  const agonistPassStudents = (state.upgrades["technical-arena"] ?? 0) < 1 ||
    trainingPlan.availableEuros < agonistCourseCost ||
    !state.collaborators.some((collaborator) =>
      collaborator.assignment === "instructor" &&
      !pendingReleaseIds.has(collaborator.id) &&
      isFree(collaborator))
    ? []
    : sortByPriority(students.filter((student) =>
        !startedStudentIds.has(student.id) &&
        !(courseXUnlocked && needsCourseXRecovery(student.forms)) &&
        qualifiedFormCandidatesOf(student).length === 0 &&
        !(formsComeFirst && learnableFormCandidatesOf(student).length > 0) &&
        !hasAvailablePersonalForms(student.id)
      ));
  for (const student of agonistPassStudents) {
    if (trainingPlan.availableEuros < agonistCourseCost) break;
    let instructor: GameState["collaborators"][number] | undefined;
    let hasAvailableInstructor = false;
    for (const candidate of state.collaborators) {
      if (
        candidate.assignment !== "instructor" ||
        pendingReleaseIds.has(candidate.id) ||
        (instructorLoads.get(candidate.id) ?? 0) >= capacity
      ) continue;
      hasAvailableInstructor = true;
      if (candidate.id === student.id) continue;
      if (
        !instructor ||
        compareInstructorTeachingPriority(
          candidate,
          instructor,
          instructorLoads,
          courseXUnlocked,
        ) < 0
      ) instructor = candidate;
    }
    if (!instructor) {
      if (!hasAvailableInstructor) break;
      continue;
    }
    const started = trainingPlan.startAgonistCourse(student.id, instructor.id);
    if (!started) continue;
    startedStudentIds.add(student.id);
    instructorLoads.set(instructor.id, (instructorLoads.get(instructor.id) ?? 0) + 1);
  }

  const nextState = trainingPlan.commit();
  if (nextState === state) rememberAutomaticTeachingNoOp(state);
  return nextState;
}
