import { getTrialDurationMs } from "../content/upgrades";
import { GAME_CONFIG } from "./config";
import { ANDREA_SIMONAZZI_ID } from "./contacts";
import { makeGameId } from "./ids";
import { nextRandom, randomBetween } from "./random";
import { indexById, replaceById } from "./replaceById";
import type { Contact, GameState, ScheduledTrial } from "./types";

export function isTutorialAndrea(state: GameState, contact: Contact | undefined): boolean {
  return contact?.specialProfileId === ANDREA_SIMONAZZI_ID && state.network.schoolCount === 0;
}

/** Il conto alla rovescia di Giornata parte alla conferma, anche senza un invito via email. */
export function bookTrial(
  state: GameState,
  contactId: string,
  now: number,
  tutorialSceneId?: ScheduledTrial["tutorialSceneId"],
): GameState {
  const [trialWait, seedAfterWait] = randomBetween(
    state.randomSeed,
    GAME_CONFIG.trialWaitMinMs,
    GAME_CONFIG.trialWaitMaxMs,
  );
  const [resultSeed, nextSeed] = nextRandom(seedAfterWait);
  const tutorialAndrea = isTutorialAndrea(state, state.contacts[indexById(state.contacts, contactId)]);
  const startsAt = now + (tutorialAndrea ? GAME_CONFIG.tutorialAndreaTrialWaitMs : trialWait);
  const trial: ScheduledTrial = {
    id: makeGameId("trial", now, state.historyArchive.completedTrials + state.scheduledTrials.length),
    contactId,
    startsAt,
    resolvesAt: startsAt + (tutorialAndrea
      ? GAME_CONFIG.tutorialAndreaTrialDurationMs
      : getTrialDurationMs(state.upgrades, GAME_CONFIG.trialDurationMs)),
    resultSeed: Math.floor(resultSeed * 2_147_483_647),
    status: "scheduled",
    tutorialSceneId,
  };
  return {
    ...state,
    randomSeed: nextSeed,
    contacts: replaceById(state.contacts, contactId, (contact) => ({
      ...contact,
      status: "trialScheduled",
    })),
    scheduledTrials: [...state.scheduledTrials, trial],
    statistics: { ...state.statistics, trialsBooked: state.statistics.trialsBooked + 1 },
  };
}
