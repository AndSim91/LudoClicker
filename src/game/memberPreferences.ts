import { unlockedItem } from "./appearanceShop";
import { canChooseColors, resolveBladeChoice, validAppearance, type AthleteAppearance } from "./athleteAppearance";
import { getCollaboratorsByContactId } from "./runtimeIndexes";
import type { Contact, GameState } from "./types";

export const MEMBER_FAVORITE_LIMIT = 50;

export function getMemberFavorites(contacts: readonly Contact[]) {
  return contacts.filter(contact => contact.status === "enrolled" && contact.favorite);
}

export function toggleMemberFavorite(state: GameState, contactId: string): GameState {
  const member = state.contacts.find(
    (contact) =>
      contact.id === contactId &&
      contact.status === "enrolled",
  );
  if (!member) return state;

  // Le vecchie scuole sopra il limite mantengono le stelle già assegnate.
  if (!member.favorite && getMemberFavorites(state.contacts).length >= MEMBER_FAVORITE_LIMIT) return state;

  const updated = { ...member };
  if (member.favorite) {
    delete updated.favorite;
    delete updated.appearance;
  } else {
    updated.favorite = true;
  }
  return { ...state, contacts: state.contacts.map(contact => contact === member ? updated : contact) };
}

export function setMemberAppearance(state: GameState, id: string, appearance: AthleteAppearance): GameState {
  const member = state.contacts.find(contact => contact.id === id);
  if (!member?.favorite || member.status !== "enrolled" || !validAppearance(member, appearance)) return state;
  const student = getCollaboratorsByContactId(state.collaborators).get(id) ?? member;
  if ((appearance.tunic || appearance.blade || appearance.hilt) && !canChooseColors(student.forms)) return state;
  for (const field of ["hair", "tunic", "blade", "hilt"] as const) {
    const value = appearance[field];
    // Non perdere una vecchia scelta in attesa di sblocco quando si modifica un altro campo.
    if (value && value !== member.appearance?.[field] && !unlockedItem(state.appearancePurchases, field, value)) return state;
  }

  const updated = { ...member };
  // Salva subito il risultato anche se il giocatore chiude l'editor durante il gesto.
  const choice = resolveBladeChoice(member, appearance);
  if (choice) {
    updated.appearance = choice.appearance;
    updated.lastBladeReaction = choice.kind;
  } else if (appearance.hair || appearance.tunic || appearance.blade || appearance.hilt) updated.appearance = { ...appearance };
  else delete updated.appearance;
  return { ...state, contacts: state.contacts.map(contact => contact === member ? updated : contact) };
}
