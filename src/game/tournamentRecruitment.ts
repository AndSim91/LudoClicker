import { getSecretLegendaryForms } from "../content/secretLegendaries";
import { startNextCampaign } from "./emailFlow";
import { releaseSwords } from "./equipment";
import { getGroupedMemberCount } from "./memberGroups";
import type { Contact, GameState } from "./types";

/** Un reclutamento diretto sostituisce la bozza, la risposta o la prova ordinaria dello stesso atleta. */
export function closeOrdinaryRecruitment(state: GameState, contact: Contact, now: number): GameState {
  const pending = state.pendingEmailOutcomes.filter((entry) => entry.contactId === contact.id);
  const drafts = state.emails.filter((email) => email.contactId === contact.id &&
    (email.status === "writing" || email.status === "readyToSend" || email.status === "sending"));
  const obsolete = state.scheduledTrials.filter((trial) => trial.contactId === contact.id &&
    trial.status === "scheduled" && (contact.status === "enrolled" || !trial.secretLegendaryId));
  if (!pending.length && !drafts.length && !obsolete.length) return state;

  const released = obsolete.reduce((sum, trial) => sum + (trial.equipmentUsed ?? 0), 0);
  const cleaned: GameState = {
    ...state,
    equipment: released ? releaseSwords(state.equipment, released) : state.equipment,
    scheduledTrials: state.scheduledTrials.filter((trial) => !obsolete.includes(trial)),
    pendingEmailOutcomes: state.pendingEmailOutcomes.filter((entry) => entry.contactId !== contact.id),
    emails: state.emails.filter((email) => !drafts.includes(email)).map((email) =>
      pending.some((entry) => entry.emailId === email.id) ? { ...email, status: "trialBooked" } : email),
  };
  return drafts.some((email) => email.status !== "sending") ? startNextCampaign(cleaned, now) : cleaned;
}

export function syncLegendaryForms(state: GameState, contact: Contact): GameState {
  const collaborator = state.collaborators.find((person) => person.contactId === contact.id);
  if (!collaborator || contact.forms.every((form) => collaborator.forms.includes(form))) return state;
  return {
    ...state,
    collaborators: state.collaborators.map((person) => person === collaborator
      ? { ...person, forms: [...new Set([...contact.forms, ...person.forms])] }
      : person),
  };
}

/** Recover a confirmed enrollment overwritten by a late invitation or trial, without paying twice. */
export function restoreTournamentRecruits(state: GameState): GameState {
  let next = state;
  let restoredMember = false;
  for (const contact of state.contacts) {
    const id = contact.secretLegendaryId;
    if (!id) continue;
    const progress = state.network.secretLegendaries[id];
    const enrolled = progress?.status === "enrolled" && progress.enrolledContactId === contact.id;
    const specialTrial = state.scheduledTrials.some((trial) => trial.contactId === contact.id &&
      trial.secretLegendaryId === id && trial.status === (enrolled ? "completed" : "scheduled"));
    const wonDuel = enrolled && state.tournaments.results.some((result) =>
      result.chroniclesDuels?.some((duel) => duel.legendaryId === id && duel.playerWins > duel.legendaryWins));
    const overwritten = enrolled && contact.status !== "enrolled" &&
      state.collaborators.some((person) => person.contactId === contact.id && person.specialProfileId === id);
    if (!overwritten && !specialTrial && !wonDuel) continue;
    if (enrolled && contact.status !== "enrolled" && !overwritten) continue;
    // The historical unlock date of Corso X is unknown. Keep it only if already learned.
    const forms = wonDuel || specialTrial
      ? [...new Set([...getSecretLegendaryForms(id), ...contact.forms])]
      : contact.forms;
    const restored: Contact = { ...contact, forms, status: enrolled ? "enrolled" : "trialScheduled" };
    if (overwritten) restoredMember = true;
    next = { ...next, contacts: next.contacts.map((entry) => entry.id === contact.id ? restored : entry) };
    next = syncLegendaryForms(next, restored);
    next = closeOrdinaryRecruitment(next, restored, state.automation.lastProcessedAt);
  }
  if (!restoredMember) return next;
  const activeMembers = next.contacts.filter((entry) => entry.status === "enrolled").length + getGroupedMemberCount(next);
  return {
    ...next,
    school: { ...next.school, activeMembers, peakActiveMembers: Math.max(next.school.peakActiveMembers, activeMembers) },
  };
}
