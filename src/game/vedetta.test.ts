import { expect, it } from "vitest";
import { getEmailQueue } from "./contactEmailPriority";
import { ANDREA_SIMONAZZI_ID, createAcquiredContacts } from "./contacts";
import { gameReducer } from "./engine";
import { createInitialState } from "./initialState";
import { selectActiveEmail } from "./selectors";
import { petVedetta } from "./vedetta";

function school(currentMonth = 8) {
  const state = createInitialState(1000);
  state.school.currentMonth = currentMonth;
  return state;
}

it("aggiunge Andrea alla coda senza iscriverlo, interrompere la bozza o duplicare il decimo contatto", () => {
  const initial = school();
  const state = gameReducer(initial, { type: "PET_VEDETTA", now: 2000 });
  const andrea = getEmailQueue(state).find((contact) => contact.specialProfileId === ANDREA_SIMONAZZI_ID);
  expect(andrea).toMatchObject({
    firstName: "Andrea", lastName: "Simonazzi", rarity: "legendary", status: "available", acquiredAt: 2000,
  });
  expect(selectActiveEmail(state)).toEqual(selectActiveEmail(initial));
  expect(state.legendaryCollaborators.encounteredProfileIds).toContain(ANDREA_SIMONAZZI_ID);
  expect(state.legendaryCollaborators.enrolledProfileIds).not.toContain(ANDREA_SIMONAZZI_ID);
  expect(state.school.activeMembers).toBe(initial.school.activeMembers);
  expect(state.statistics.contactsAcquired).toBe(initial.statistics.contactsAcquired + 1);
  expect(petVedetta(state, 3000)).toBe(state);
  const later = createAcquiredContacts(state, 5, "event", 4000);
  expect(later.contacts.some((contact) => contact.specialProfileId === ANDREA_SIMONAZZI_ID)).toBe(false);
});

it("in un altro agosto apre la prima bozza se la posta era vuota", () => {
  const state = school(20);
  state.network.schoolCount = 1;
  state.contacts = [];
  state.emails = [];
  const next = petVedetta(state, 2000);
  expect(next.contacts).toHaveLength(1);
  expect(next.contacts[0]).toMatchObject({ specialProfileId: ANDREA_SIMONAZZI_ID, status: "writing" });
  expect(selectActiveEmail(next)?.contactId).toBe(next.contacts[0].id);
  expect(petVedetta(next, 3000)).toBe(next);
});

it.each([7, 9, 19, 21])("ignora la carezza fuori da agosto, mese %i", (month) => {
  const state = school(month);
  expect(petVedetta(state, 2000)).toBe(state);
});

it.each(["invited", "trialScheduled", "enrolled"] as const)("non sostituisce Andrea se è già presente (%s)", (status) => {
  const state = school();
  state.contacts[1] = { ...state.contacts[1], specialProfileId: ANDREA_SIMONAZZI_ID, rarity: "legendary", status };
  expect(petVedetta(state, 2000)).toBe(state);
});

it("recupera un ex iscritto con la sua identità e i progressi conservati", () => {
  const state = school(32);
  const former = { ...state.contacts[1], specialProfileId: ANDREA_SIMONAZZI_ID, status: "departed" as const,
    firstName: "Andrea", lastName: "Simonazzi", rarity: "legendary" as const, arenaBase: 77 };
  state.contacts[1] = former;
  const next = petVedetta(state, 2000);
  expect(next.contacts).toHaveLength(state.contacts.length);
  expect(getEmailQueue(next)).toContainEqual(expect.objectContaining({ id: former.id, arenaBase: 77, status: "available" }));
});
