import { getCalendarMonth } from "./calendar";
import {
  ANDREA_SIMONAZZI_ID,
  ANDREA_SIMONAZZI_PROFILE,
  addLegendaryEncounters,
  createAcquiredContacts,
  mergeAcquiredContacts,
} from "./contacts";
import { closeOrdinaryRecruitment } from "./tournamentRecruitment";
import { bookTrial } from "./trialBooking";
import type { GameState } from "./types";

export function petVedetta(state: GameState, now: number): GameState {
  if (getCalendarMonth(state.school.currentMonth) !== 8) return state;

  // Vale anche per chi aveva già trovato Andrea con Vedetta prima della prova diretta.
  const andrea = state.contacts.find((contact) => contact.specialProfileId === ANDREA_SIMONAZZI_ID &&
    contact.status !== "departed" && contact.status !== "lost");
  if (andrea) {
    if (andrea.status === "enrolled" || andrea.status === "trialScheduled" ||
        state.legendaryCollaborators.enrolledProfileIds.includes(ANDREA_SIMONAZZI_ID) ||
        state.collaborators.some((person) => person.specialProfileId === ANDREA_SIMONAZZI_ID)) return state;
    const ready = andrea.status === "available" ? state : closeOrdinaryRecruitment(state, andrea, now);
    return bookTrial(ready, andrea.id, now);
  }

  const { contacts, nextSeed } = createAcquiredContacts(state, 1, "event", now, {
    firstProfile: ANDREA_SIMONAZZI_PROFILE,
  });
  const [contact] = contacts;
  if (!contact) return state;

  return bookTrial({
    ...state,
    randomSeed: nextSeed,
    contacts: mergeAcquiredContacts(state.contacts, contacts),
    legendaryCollaborators: addLegendaryEncounters(state.legendaryCollaborators, contacts),
    statistics: { ...state.statistics, contactsAcquired: state.statistics.contactsAcquired + 1 },
  }, contact.id, now);
}
