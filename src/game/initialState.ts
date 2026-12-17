import { createAnnualLedger } from "./annualReport";
import { createInitialCareerStatistics } from "./career";
import { createInitialUpgradeLevels } from "../content/upgrades";
import { createInitialShortGoal } from "../content/shortGoals";
import { GAME_CONFIG } from "./config";
import { createCampaign, createWelcomeMessage } from "./campaignContent";
import { createInitialContacts } from "./contacts";
import type { GameState, LegendaryCollaboratorProgress } from "./types";
import { createEmptyHistoryArchive } from "./historyArchive";
import { createSecretLegendaryProgress } from "./legendaryAvailability";
import { createInitialCollaboratorManagement } from "./collaboratorManagement";
import { createInitialLightInflationState } from "./lightInflation";
import { createInitialGadgetState } from "./gadgetState";

/** Every school starts in January of school year 0; school year 1 starts in September (08/10/2026). */
const START_MONTH = 1;

export function createInitialState(
  now = Date.now(),
  displayName = "",
  includeAndrea = true,
  existingLegendaryProgress?: LegendaryCollaboratorProgress,
): GameState {
  const initialSeed = (now ^ 0x5f3759df) | 0;
  const legendaryProgress = existingLegendaryProgress ?? {
    encounteredProfileIds: [],
    enrolledProfileIds: [],
    enrollmentAttempts: {},
    retainedProgress: {},
  };
  const initialContacts = createInitialContacts(
    now,
    includeAndrea,
    initialSeed,
    legendaryProgress,
  );
  const contacts = initialContacts.contacts;

  const state: GameState = {
    version: GAME_CONFIG.version,
    saveCompatibilityVersion: GAME_CONFIG.saveCompatibilityVersion,
    createdAt: now,
    lastSavedAt: now,
    randomSeed: initialContacts.nextSeed,
    profile: { displayName },
    school: {
      name: "Ordine delle Onde",
      city: "Genova",
      accentColor: "#0f6cbd",
      activeMembers: 0,
      peakActiveMembers: 0,
      fame: 0,
      euros: 0,
      followers: 0,
      currentMonth: START_MONTH,
      nextFeeAt: now + GAME_CONFIG.gameMonthMs,
    },
    player: { writingPower: 1 },
    network: {
      reputation: 0,
      reputationUpgrades: {},
      schools: [],
      schoolCount: 0,
      monthlyRent: 0,
      prestigeOfferSent: false,
      secretLegendaries: createSecretLegendaryProgress(),
    },
    contacts,
    emails: [createCampaign(contacts[0], 0, now, displayName)],
    pendingEmailOutcomes: [],
    scheduledTrials: [],
    messages: [createWelcomeMessage(now)],
    acquisitionEvents: [],
    achievements: [],
    finale: { completato: false },
    moments: { seen: [], queue: [] },
    narrative: {
      nextEventAt: now + GAME_CONFIG.narrativeEventMinMs,
      history: [],
    },
    tutorial: {
      completedSceneIds: [],
      skippedSceneIds: [],
      triggeredSceneIds: [],
    },
    shortGoal: createInitialShortGoal(now),
    activities: { eventCooldowns: {} },
    equipment: {
      totalSwords: GAME_CONFIG.initialSwords,
      availableSwords: GAME_CONFIG.initialSwords,
      damagedSwords: 0,
      wear: 0,
    },
    lightInflation: createInitialLightInflationState(),
    gadgets: createInitialGadgetState(START_MONTH),
    legendaryPity: 0,
    legendaryCollaborators: initialContacts.progress,
    tournaments: {
      results: [],
      missedTournaments: [],
      immuneContactIds: [],
      skippedSeasons: [],
      ordinaryVictoryAchieved: false,
      championsVictoryCurrentSchool: false,
      chronicles: { unlocked: false, keys: 0 },
      reptile: {
        unlocked: false,
        fameXp: 0,
        victories: 0,
        hall: [],
      },
    },
    collaborators: [],
    collaboratorManagement: createInitialCollaboratorManagement(),
    secretUpgradeDiscoveries: [],
    automation: {
      lastProcessedAt: now,
      autoSendEmails: true,
      autoTeachingEnabled: true,
      writingBuffer: 0,
      lessonBuffer: 0,
      socialContentBuffer: 0,
      equipmentBuffer: 0,
      equipmentPreparedWork: 0,
      contactGainBuffer: 0,
    },
    statistics: {
      inputs: 0,
      emailsSent: 0,
      trialsBooked: 0,
      trialsCompleted: 0,
      contactsLost: 0,
      membersEnrolled: 0,
      membersDeparted: 0,
      eurosEarned: 0,
      contactsAcquired: 0,
      peopleMet: 0,
      demonstrationsGiven: 0,
      eventsCompleted: 0,
      maintenanceCompleted: 0,
      collaboratorsRecruited: 0,
      automatedCharacters: 0,
      socialContacts: 0,
      socialContentCycles: 0,
      socialFollowersGained: 0,
      formsCompleted: 0,
      narrativeEvents: 0,
      career: createInitialCareerStatistics(),
    },
    historyArchive: createEmptyHistoryArchive(),
    unlocks: {
      upgrades: false,
      collaborators: false,
      social: false,
      forms: false,
      tournaments: false,
      gadget: false,
    },
    upgrades: createInitialUpgradeLevels(),
    music: { purchased: [], favorites: [] },
  };
  return { ...state, annual: { ledger: createAnnualLedger(state, now) } };
}
