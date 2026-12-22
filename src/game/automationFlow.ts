import { getReptileOrdinaryShare } from "./reptileSectors";
import {
  FORM_DEFINITIONS,
  canTrainForm,
  getInstructorAthleticPreparationProductivity,
  getFormDefinition,
  getFormTrainingCount,
  getStudentFormCost,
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
import { getExcellenceBonus, getWorkProductivity } from "./sectorMastery";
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
  inTeachingOrder,
  getAutomaticTeachingRarityPriority,
  type AutomaticTeachingStudentPriority,
} from "./automaticTeachingPriority";
import { getTeachingPriorityDepartureChance } from "./formulas";
import { getDepartureRiskReduction } from "../content/upgrades";
import { getAthleticPreparationShare } from "./trainingShares";
import { createAutomaticInstructorSlots } from "./automaticInstructorSlots";
import {
  selectActiveEmail,
  selectAthleticPreparationInstructorIds,
  selectInstructorCapacity,
} from "./selectors";
import { getSocialContentCharacters } from "./social";
import { getContactsById, getInstructorTeachingCounts } from "./runtimeIndexes";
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
  contacts: GameState["contacts"];
  collaborators: GameState["collaborators"];
}

const automaticTeachingNoOpCache = new WeakMap<
  GameState["historyArchive"],
  AutomaticTeachingNoOp
>();

type Training = GameState["contacts"][number]["training"];

function sameTraining(a: Training, b: Training): boolean {
  return a === b || (
    (a?.instructorId ?? a?.requestedInstructorId) === (b?.instructorId ?? b?.requestedInstructorId) &&
    a?.technicianId === b?.technicianId && a?.formId === b?.formId
  );
}

// Il motore conserva le liste e le singole schede immutate. Una modifica
// alla maestria o alla durata di una lezione non libera un posto.
function hasSameAutomaticTeachingContacts(
  cached: GameState["contacts"],
  current: GameState["contacts"],
): boolean {
  return cached === current || (cached.length === current.length && cached.every((previous, index) => {
    const contact = current[index];
    return previous === contact || (previous.id === contact.id &&
      previous.status === contact.status &&
      previous.forms === contact.forms &&
      previous.formBranchPreferences === contact.formBranchPreferences &&
      sameTraining(previous.training, contact.training) &&
      previous.lastFormTrainingYear === contact.lastFormTrainingYear &&
      previous.formTrainingYearCount === contact.formTrainingYearCount &&
      previous.lastAgonistCourseYear === contact.lastAgonistCourseYear &&
      previous.favorite === contact.favorite &&
      previous.rarity === contact.rarity &&
      previous.acquiredAt === contact.acquiredAt);
  }));
}

function hasSameAutomaticTeachingCollaborators(
  cached: GameState["collaborators"],
  current: GameState["collaborators"],
): boolean {
  return cached === current || (cached.length === current.length && cached.every((previous, index) => {
    const collaborator = current[index];
    return previous === collaborator || (previous.id === collaborator.id &&
      previous.contactId === collaborator.contactId &&
      previous.assignment === collaborator.assignment &&
      previous.forms === collaborator.forms &&
      previous.instructorForms === collaborator.instructorForms &&
      previous.technicianForms === collaborator.technicianForms &&
      previous.formBranchPreferences === collaborator.formBranchPreferences &&
      sameTraining(previous.training, collaborator.training) &&
      previous.lastFormTrainingYear === collaborator.lastFormTrainingYear &&
      previous.formTrainingYearCount === collaborator.formTrainingYearCount &&
      previous.lastAgonistCourseYear === collaborator.lastAgonistCourseYear &&
      previous.rarity === collaborator.rarity &&
      previous.specialProfileId === collaborator.specialProfileId);
  }));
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
    contacts: state.contacts,
    collaborators: state.collaborators,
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
      writingProductivity += getWorkProductivity(state, collaborator);
    } else if (collaborator.assignment === "equipment") {
      equipmentProductivity += getWorkProductivity(state, collaborator);
    }
  }
  // A sector still filling its Reptile bar keeps half its power for the bar.
  writingProductivity *= getReptileOrdinaryShare(state, "writing");
  equipmentProductivity *= getReptileOrdinaryShare(state, "equipment");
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
        (1 + getExcellenceBonus(state, collaborator)) *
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

/** Senza un Istruttore libero nessuna lezione automatica può partire. */
function canStartAnyAutomaticCourse(
  state: GameState,
  pendingReleaseIds: ReadonlySet<string>,
): boolean {
  const capacity = selectInstructorCapacity(state);
  const loads = getInstructorTeachingCounts(state.contacts, state.collaborators);
  return state.collaborators.some((collaborator) =>
    collaborator.assignment === "instructor" &&
    !pendingReleaseIds.has(collaborator.id) &&
    (loads.get(collaborator.id) ?? 0) < capacity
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
  if (!canStartAnyAutomaticCourse(state, pendingReleaseIds)) {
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
  // Tappa del Consiglio delle Onde (12/10/2026, first school, from the first Scolastico
  // to the Consiglio): Ultra Rari go first for F1, F2 and Corso Y, as if they were favorites.
  const councilTappa = state.network.schoolCount === 0 &&
    state.tournaments.firstSchoolTournamentMonth !== undefined &&
    !state.collaboratorManagement.aggregateViewUnlocked;
  const capacity = selectInstructorCapacity(state);
  const instructorLoads = new Map(
    getInstructorTeachingCounts(state.contacts, state.collaborators),
  );
  const slots = createAutomaticInstructorSlots(
    state.collaborators, pendingReleaseIds, instructorLoads, capacity, courseXUnlocked,
  );
  let freePlaces = slots.freePlaces;
  const trainingPlan = createTrainingPlan
    ? createTrainingPlan(state, now, instructorLoads, slots.pick)
    : createSequentialTrainingStartPlan(
        state,
        now,
        startFormTraining,
        startAgonistCourse,
      );
  const instructorBranchCapacity = getInstructorStudentBranchCapacity(state.upgrades);
  type Student = (typeof students)[number];
  // Already cached by the student's Forme (formProgression.ts).
  const automaticFormCandidatesOf = (student: Student) => getAutomaticFormCandidates(
    student,
    courseXUnlocked,
    unrestrictedFormBranches,
    instructorBranchCapacity,
  );
  // Forms the student could learn this year, with or without a free Istruttore now.
  // They depend only on the student (an unchanged object between steps) and on the
  // settings in `learnableKey`, so they are kept across steps (14/10/2026).
  const learnableKey = `${courseXUnlocked}|${unrestrictedFormBranches}|${instructorBranchCapacity}|${trainingYear}|${annualTrainingLimit}`;
  const learnableFormCandidatesOf = (student: Student) => {
    const cached = learnableFormCandidatesCache.get(student);
    if (cached?.key === learnableKey) return cached.forms;
    const forms = computeLearnable(student);
    learnableFormCandidatesCache.set(student, { key: learnableKey, forms });
    return forms;
  };
  const computeLearnable = (student: Student) =>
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
  // Per il Corso Agonisti conta anche una Forma con tutti gli istruttori occupati.
  const hasQualifiedForm = (student: Student) =>
    learnableFormCandidatesOf(student).some((formId) => slots.hasQualified(formId, student.id));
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
  const departureRiskReduction = getDepartureRiskReduction(state.upgrades);
  // Forms with a Tecnico able to hold a Corso Istruttori (assigned as Istruttore).
  const technicianForms = new Set(state.collaborators.flatMap((collaborator) =>
    collaborator.assignment === "instructor" ? collaborator.technicianForms ?? [] : []
  ));
  const computeStudentPriority = (student: Student, originalOrder: number) => {
    const contact = "acquiredAt" in student
      ? student
      : getContactsById(state.contacts).get(student.contactId);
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
      isFavorite: councilPriority || contact?.favorite === true,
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
      originalOrder,
    };
  };
  // A member's priority depends only on the member (an unchanged object between
  // steps) and on the settings in `priorityKey`, so it is kept across steps; only its
  // position in today's list is set again (14/10/2026). Collaborators read their
  // contact and the favorites, so they are computed every time.
  const priorityKey = `${state.school.currentMonth}|${departureRiskReduction}|${councilTappa}|${courseXUnlocked}|${unrestrictedFormBranches}|${instructorBranchCapacity}`;
  const priorityOf = (student: Student, originalOrder: number) => {
    if (!("acquiredAt" in student)) return computeStudentPriority(student, originalOrder);
    const kept = memberPriorityCache.get(student);
    const qualification = state.tournaments.qualification;
    if (kept?.key === priorityKey && kept.qualification === qualification) {
      return kept.priority.originalOrder === originalOrder ? kept.priority : { ...kept.priority, originalOrder };
    }
    const priority = computeStudentPriority(student, originalOrder);
    memberPriorityCache.set(student, { key: priorityKey, qualification, priority });
    return priority;
  };

  const startedStudentIds = new Set<string>();
  // Prima vengono tentate tutte le Forme, nell'ordine degli allievi.
  // Arena Tecnica e Corso Agonisti usano soltanto la capienza rimasta.
  const agonistCourseCost = getAgonistCourseCost(state);
  // 13/10/2026: who can still learn a Forma this year waits until April for the
  // Corso Agonisti; without learnable Forme it is open from September.
  const calendarMonth = getCalendarMonth(state.school.currentMonth);
  const formsComeFirst = calendarMonth >= 9 || calendarMonth < 4;
  // I posti e i fondi possono solo diminuire. Controlliamo di nuovo la
  // disponibilità al turno dello studente perché la prima Forma può essere piena.
  const availableForm = (student: Student) =>
    learnableFormCandidatesOf(student).find((formId) => {
      const definition = getFormDefinition(formId);
      return definition && trainingPlan.availableEuros >= getStudentFormCost(definition.cost) &&
        slots.pick(formId, student.id);
    });

  for (const student of inTeachingOrder(students, student => !!availableForm(student), priorityOf)) {
    const form = availableForm(student);
    if (!form) continue;
    const started = trainingPlan.startFormTraining(student.id, form);
    if (!started) continue;
    startedStudentIds.add(student.id);
    const instructorId = started.training.instructorId ?? started.training.requestedInstructorId;
    if (instructorId) {
      instructorLoads.set(instructorId, (instructorLoads.get(instructorId) ?? 0) + 1);
      if (--freePlaces === 0) break;
    }
  }

  const canStartAgonist = (state.upgrades["technical-arena"] ?? 0) >= 1 &&
    trainingPlan.availableEuros >= agonistCourseCost && freePlaces > 0;
  const eligibleForAgonist = (student: Student) =>
    !startedStudentIds.has(student.id) &&
    !(courseXUnlocked && needsCourseXRecovery(student.forms)) &&
    !hasQualifiedForm(student) &&
    !(formsComeFirst && learnableFormCandidatesOf(student).length > 0) &&
    !hasAvailablePersonalForms(student.id);
  const agonists = canStartAgonist ? inTeachingOrder(students, eligibleForAgonist, priorityOf) : [];
  for (const student of agonists) {
    if (trainingPlan.availableEuros < agonistCourseCost) break;
    const instructor = slots.pick(undefined, student.id);
    if (!instructor) continue;
    const started = trainingPlan.startAgonistCourse(student.id, instructor.id);
    if (!started) continue;
    instructorLoads.set(instructor.id, (instructorLoads.get(instructor.id) ?? 0) + 1);
    if (--freePlaces === 0) break;
  }

  const nextState = trainingPlan.commit();
  if (nextState === state) rememberAutomaticTeachingNoOp(state);
  return nextState;
}
