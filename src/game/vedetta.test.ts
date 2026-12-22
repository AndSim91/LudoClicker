import { expect, it } from "vitest";
import { GAME_CONFIG } from "./config";
import { getEmailQueue } from "./contactEmailPriority";
import { ANDREA_SIMONAZZI_ID, createAcquiredContacts } from "./contacts";
import { finalizeEmail, resolveEmailOutcome, startNextCampaign } from "./emailFlow";
import { gameReducer } from "./engine";
import { createInitialState } from "./initialState";
import { selectActiveEmail } from "./selectors";
import { processScheduledTrialStarts, resolveTrial } from "./trialFlow";
import { petVedetta } from "./vedetta";

function school(currentMonth = 8) {
  const state = createInitialState(1000);
  state.school.currentMonth = currentMonth;
  return state;
}

it("avvia subito il conto alla rovescia di Andrea senza passare dalla posta o anticipare l'iscrizione", () => {
  const initial = school();
  const state = gameReducer(initial, { type: "PET_VEDETTA", now: 2000 });
  const andrea = state.contacts.find((contact) => contact.specialProfileId === ANDREA_SIMONAZZI_ID)!;
  expect(andrea).toMatchObject({
    firstName: "Andrea", lastName: "Simonazzi", rarity: "legendary", status: "trialScheduled", acquiredAt: 2000,
  });
  expect(getEmailQueue(state)).toEqual(getEmailQueue(initial));
  expect(selectActiveEmail(state)).toEqual(selectActiveEmail(initial));
  expect(state.pendingEmailOutcomes).toEqual([]);
  expect(state.scheduledTrials).toHaveLength(1);
  const [trial] = state.scheduledTrials;
  expect(trial).toMatchObject({
    contactId: andrea.id, status: "scheduled", startsAt: 2000 + GAME_CONFIG.tutorialAndreaTrialWaitMs,
    resolvesAt: 2000 + GAME_CONFIG.tutorialAndreaTrialWaitMs + GAME_CONFIG.tutorialAndreaTrialDurationMs,
  });
  expect(state.statistics.trialsBooked).toBe(initial.statistics.trialsBooked + 1);
  expect(state.legendaryCollaborators.encounteredProfileIds).toContain(ANDREA_SIMONAZZI_ID);
  expect(state.legendaryCollaborators.enrolledProfileIds).not.toContain(ANDREA_SIMONAZZI_ID);
  expect(state.school.activeMembers).toBe(initial.school.activeMembers);
  expect(state.statistics.contactsAcquired).toBe(initial.statistics.contactsAcquired + 1);
  expect(petVedetta(state, 3000)).toBe(state);
  const later = createAcquiredContacts(state, 5, "event", 4000);
  expect(later.contacts.some((contact) => contact.specialProfileId === ANDREA_SIMONAZZI_ID)).toBe(false);
  expect(processScheduledTrialStarts(state, trial.startsAt - 1)).toBe(state);
  const started = processScheduledTrialStarts(state, trial.startsAt);
  expect(started.scheduledTrials[0].equipmentUsed).toBe(1);
  expect(petVedetta(started, trial.startsAt + 1)).toBe(started);
  const enrolled = resolveTrial(started, started.scheduledTrials[0], trial.resolvesAt, 1);
  expect(enrolled.legendaryCollaborators.enrolledProfileIds).toContain(ANDREA_SIMONAZZI_ID);
  expect(petVedetta(enrolled, trial.resolvesAt + 1)).toBe(enrolled);
});

it("nelle scuole successive prenota la prova normale anche a posta vuota", () => {
  const state = school(20);
  state.network.schoolCount = 1;
  state.contacts = [];
  state.emails = [];
  const next = petVedetta(state, 2000);
  expect(next.contacts).toHaveLength(1);
  expect(next.contacts[0]).toMatchObject({ specialProfileId: ANDREA_SIMONAZZI_ID, status: "trialScheduled" });
  expect(next.emails).toEqual([]);
  expect(next.scheduledTrials[0].startsAt).toBe(2000 + GAME_CONFIG.trialWaitMinMs);
  expect(petVedetta(next, 3000)).toBe(next);
});

it.each([7, 9, 19, 21])("ignora la carezza fuori da agosto, mese %i", (month) => {
  const state = school(month);
  expect(petVedetta(state, 2000)).toBe(state);
});

it.each(["trialScheduled", "enrolled"] as const)("non sostituisce Andrea se è già presente (%s)", (status) => {
  const state = school();
  state.contacts[1] = { ...state.contacts[1], specialProfileId: ANDREA_SIMONAZZI_ID, rarity: "legendary", status };
  expect(petVedetta(state, 2000)).toBe(state);
});

function withAndreaInQueue() {
  const state = school();
  state.contacts[1] = {
    ...state.contacts[1], specialProfileId: ANDREA_SIMONAZZI_ID, rarity: "legendary",
    firstName: "Andrea", lastName: "Simonazzi", status: "available",
  };
  return state;
}

it("sposta Andrea dalla vecchia coda alla prova una sola volta", () => {
  const state = withAndreaInQueue();
  const next = petVedetta(state, 2000);
  expect(getEmailQueue(next)).not.toContainEqual(expect.objectContaining({ specialProfileId: ANDREA_SIMONAZZI_ID }));
  expect(next.contacts).toHaveLength(state.contacts.length);
  expect(next.statistics.contactsAcquired).toBe(state.statistics.contactsAcquired);
  expect(next.scheduledTrials[0].contactId).toBe(state.contacts[1].id);
  expect(petVedetta(next, 3000)).toBe(next);
});

it("sostituisce solo la bozza di Andrea e impedisce risposte tardive o prove doppie", () => {
  const state = withAndreaInQueue();
  const writing = startNextCampaign({ ...state, emails: [], contacts: state.contacts.slice(1) }, 1000);
  const draft = writing.emails[0];
  const next = petVedetta(writing, 2000);
  expect(next.scheduledTrials[0].contactId).toBe(draft.contactId);
  expect(selectActiveEmail(next)?.contactId).toBe(state.contacts[2].id);

  const sent = finalizeEmail({ ...writing, emails: [{ ...draft, status: "sending" }] }, draft.id, 2000);
  const pending = sent.pendingEmailOutcomes[0];
  const booked = petVedetta(sent, 2100);
  expect(booked.pendingEmailOutcomes).toHaveLength(0);
  expect(booked.scheduledTrials).toHaveLength(1);
  expect(booked.emails.find((email) => email.id === draft.id)?.status).toBe("trialBooked");
  expect(resolveEmailOutcome(booked, pending, pending.resolvesAt)).toBe(booked);
});

it("recupera un ex iscritto con la sua identità e i progressi conservati", () => {
  const state = school(32);
  const former = { ...state.contacts[1], specialProfileId: ANDREA_SIMONAZZI_ID, status: "departed" as const,
    firstName: "Andrea", lastName: "Simonazzi", rarity: "legendary" as const, arenaBase: 77 };
  state.contacts[1] = former;
  const next = petVedetta(state, 2000);
  expect(next.contacts).toHaveLength(state.contacts.length);
  expect(next.contacts[1]).toMatchObject({ id: former.id, arenaBase: 77, status: "trialScheduled" });
  expect(next.scheduledTrials[0].contactId).toBe(former.id);
});
