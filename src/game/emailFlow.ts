import {
  chooseEmailPresentationLevel,
  getEmailExpansion,
  getEmailPresentationMix,
} from "../content/emailPresentation";
import { getEmailBuildLength } from "../content/emailBuild";
import { getUpgradeEffectTotal } from "../content/upgrades";
import { getEmailBookingChance } from "./formulas";
import { GAME_CONFIG } from "./config";
import { createCampaign } from "./campaignContent";
import { getNextEmailContact } from "./contactEmailPriority";
import { materializePooledContact } from "./contacts";
import { makeGameId } from "./ids";
import { indexById, replaceById } from "./replaceById";
import { nextRandom, randomBetween } from "./random";
import { addMessage } from "./stateUpdates";
import { selectActiveEmail } from "./selectors";
import {
  FIRST_EVENT_TUTORIAL_SCENE_ID,
  isTutorialSceneFinished,
  isTutorialScenePending,
} from "./tutorialProgress";
import { bookTrial, isTutorialAndrea } from "./trialBooking";
import type { GameState, PendingEmailOutcome } from "./types";

export { getNextEmailContact };

export function startNextCampaign(currentState: GameState, now: number): GameState {
  if (selectActiveEmail(currentState)) return currentState;
  let state = currentState;
  let nextContact = getNextEmailContact(state);
  if (!nextContact) {
    const pooled = materializePooledContact(state, now);
    if (!pooled) return state;
    ({ state, contact: nextContact } = pooled);
  }

  const mix = getEmailPresentationMix(state.upgrades);
  let presentationLevel = mix.newLevel;
  let randomSeed = state.randomSeed;
  if (mix.newCatalogShare > 0 && mix.newCatalogShare < 1) {
    const [roll, nextSeed] = nextRandom(randomSeed);
    presentationLevel = chooseEmailPresentationLevel(state.upgrades, roll);
    randomSeed = nextSeed;
  }
  const createdEmail = createCampaign(
    nextContact,
    state.historyArchive.emails.count + state.emails.length,
    now,
    state.profile.displayName,
    presentationLevel,
    state.school.name,
    state.school.city,
    getEmailExpansion(state.upgrades, presentationLevel),
  );
  const initialProgress = getUpgradeEffectTotal(
    state.upgrades,
    "emailInitialProgress",
  );
  const startShare = Math.min(0.25, initialProgress);
  const email = startShare > 0
    ? {
        ...createdEmail,
        revealedCharacters: Math.floor(getEmailBuildLength(createdEmail) * startShare),
      }
    : createdEmail;
  return {
    ...state,
    randomSeed,
    contacts: replaceById(state.contacts, nextContact.id, (contact) => ({
      ...contact,
      status: "writing",
      // Solo questo destinatario esce dalla coda quando si apre la sua bozza.
      prioritizedForEmail: false,
    })),
    emails: [...state.emails, email],
  };
}

export function finalizeEmail(state: GameState, emailId: string, now: number): GameState {
  const email = state.emails.find((candidate) => candidate.id === emailId);
  if (!email || email.status !== "sending") return state;

  const [bookingRoll, afterRoll] = nextRandom(state.randomSeed);
  const [outcomeDelay, nextSeed] = randomBetween(
    afterRoll,
    GAME_CONFIG.emailOutcomeMinMs,
    GAME_CONFIG.emailOutcomeMaxMs,
  );
  const guaranteedTutorialBooking = state.statistics.emailsSent === 0;
  const waitsForEventTutorial =
    isTutorialSceneFinished(state, "first-invitation") &&
    isTutorialScenePending(state, FIRST_EVENT_TUTORIAL_SCENE_ID);
  const reservesBookingForEventTutorial = guaranteedTutorialBooking && waitsForEventTutorial;
  // Lost emails in a row, newest first, up to the last booked trial.
  let emailLossStreak = 0;
  for (let index = state.emails.length - 1; index >= 0; index -= 1) {
    const { status } = state.emails[index];
    if (status === "trialBooked") break;
    if (status === "lost") emailLossStreak += 1;
  }
  const protectedBooking = emailLossStreak >= GAME_CONFIG.conversionGuaranteeFailures;
  const recipient = state.contacts[indexById(state.contacts, email.contactId)];
  const result =
    guaranteedTutorialBooking || protectedBooking ||
      bookingRoll < getEmailBookingChance(state, recipient?.rarity ?? "common")
      ? "trialBooked"
      : "lost";
  const outcome: PendingEmailOutcome = {
    id: makeGameId("outcome", now, state.statistics.emailsSent),
    emailId: email.id,
    contactId: email.contactId,
    resolvesAt: now + (isTutorialAndrea(state, recipient)
      ? GAME_CONFIG.tutorialAndreaOutcomeMs
      : outcomeDelay),
    result,
    tutorialSceneId: reservesBookingForEventTutorial
      ? FIRST_EVENT_TUTORIAL_SCENE_ID
      : undefined,
    waitForTutorialEvent: waitsForEventTutorial || undefined,
  };

  let nextState: GameState = {
    ...state,
    randomSeed: nextSeed,
    emails: replaceById(state.emails, email.id, (candidate) => ({
      ...candidate,
      status: "sent",
      sentAt: now,
      sendCompletesAt: undefined,
    })),
    contacts: replaceById(state.contacts, email.contactId, (contact) => ({
      ...contact,
      status: "invited",
    })),
    pendingEmailOutcomes: [...state.pendingEmailOutcomes, outcome],
    statistics: { ...state.statistics, emailsSent: state.statistics.emailsSent + 1 },
  };
  nextState = startNextCampaign(nextState, now);
  if (state.statistics.emailsSent === 0) {
    nextState = addMessage(
      nextState,
      now,
      "Inviata la prima email!",
      waitsForEventTutorial
        ? "Il primo invito è partito! Completa la missione Inviti in partenza, poi segui il tutorial Eventi per ricevere le prime risposte."
        : "Il primo invito è partito! Mentre aspetti la risposta puoi continuare a scrivere.",
      "system",
    );
  }
  return nextState;
}

export function resolveEmailOutcome(
  state: GameState,
  outcome: PendingEmailOutcome,
  now: number,
): GameState {
  if (!state.pendingEmailOutcomes.some((candidate) => candidate.id === outcome.id)) return state;

  const nextState: GameState = {
    ...state,
    pendingEmailOutcomes: state.pendingEmailOutcomes.filter(
      (candidate) => candidate.id !== outcome.id,
    ),
  };

  const contact = state.contacts[indexById(state.contacts, outcome.contactId)];
  if (contact?.status === "enrolled" || contact?.status === "trialScheduled") {
    return {
      ...nextState,
      emails: replaceById(nextState.emails, outcome.emailId, (email) => ({ ...email, status: "trialBooked" })),
    };
  }
  if (outcome.result === "lost") {
    return {
      ...nextState,
      contacts: replaceById(nextState.contacts, outcome.contactId, (contact) => ({
        ...contact,
        status: "lost",
      })),
      emails: replaceById(nextState.emails, outcome.emailId, (email) => ({
        ...email,
        status: "lost",
      })),
      statistics: {
        ...nextState.statistics,
        contactsLost: nextState.statistics.contactsLost + 1,
      },
    };
  }

  return bookTrial({
    ...nextState,
    emails: replaceById(nextState.emails, outcome.emailId, (email) => ({
      ...email,
      status: "trialBooked",
    })),
  }, outcome.contactId, now, outcome.tutorialSceneId);
}
