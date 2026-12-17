import { replaceById } from "./replaceById";
import { getFirstAvailableContactIndex } from "./runtimeIndexes";
import type { Contact, GameState } from "./types";

function emailPriority(state: GameState, contact: Contact): number {
  // Nei vecchi salvataggi l'unica scelta manuale valeva true, cioè 1.
  if (contact.prioritizedForEmail) return Number(contact.prioritizedForEmail);
  const councilBoost = state.network.schoolCount === 0 && state.collaborators.length < 8;
  return councilBoost && (contact.rarity === "ultra-rare" || contact.rarity === "legendary")
    ? 0
    : -1;
}

/** A parità di priorità resta l'ordine di arrivo. La bozza è già fuori dalla coda. */
export function getEmailQueue(state: GameState): Contact[] {
  return state.contacts
    .filter((contact) => contact.status === "available")
    .sort((a, b) => emailPriority(state, b) - emailPriority(state, a));
}

/** Stesso ordine della finestra, senza ordinare l'intera lista a ogni invio automatico. */
export function getNextEmailContact(state: GameState): Contact | undefined {
  const first = getFirstAvailableContactIndex(state.contacts);
  let next = state.contacts[first];
  if (!next) return undefined;
  let best = emailPriority(state, next);
  for (let i = first + 1; i < state.contacts.length; i += 1) {
    const contact = state.contacts[i];
    if (contact.status !== "available") continue;
    const priority = emailPriority(state, contact);
    if (priority > best) {
      best = priority;
      next = contact;
    }
  }
  return next;
}

export function setContactEmailPriority(state: GameState, contactId: string): GameState {
  const contact = state.contacts.find(
    (candidate) => candidate.id === contactId && candidate.status === "available",
  );
  if (!contact) return state;

  const next = getNextEmailContact(state);
  if (contact === next && contact.prioritizedForEmail) return state;
  const priority = Number(next?.prioritizedForEmail ?? 0) + 1;
  return {
    ...state,
    contacts: replaceById(state.contacts, contactId, (candidate) => ({
      ...candidate,
      prioritizedForEmail: priority,
    })),
  };
}
