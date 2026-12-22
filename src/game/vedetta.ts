import { getCalendarMonth } from "./calendar";
import {
  ANDREA_SIMONAZZI_PROFILE,
  addLegendaryEncounters,
  createAcquiredContacts,
  mergeAcquiredContacts,
} from "./contacts";
import { startNextCampaign } from "./emailFlow";
import type { GameState } from "./types";

export function petVedetta(state: GameState, now: number): GameState {
  if (getCalendarMonth(state.school.currentMonth) !== 8) return state;
  const { contacts, nextSeed } = createAcquiredContacts(state, 1, "event", now, {
    firstProfile: ANDREA_SIMONAZZI_PROFILE,
  });
  if (!contacts.length) return state;

  return startNextCampaign({
    ...state,
    randomSeed: nextSeed,
    contacts: mergeAcquiredContacts(state.contacts, contacts),
    legendaryCollaborators: addLegendaryEncounters(state.legendaryCollaborators, contacts),
    statistics: { ...state.statistics, contactsAcquired: state.statistics.contactsAcquired + 1 },
  }, now);
}
