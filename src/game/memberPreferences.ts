import { canChooseColors, validAppearance, type AthleteAppearance } from "./athleteAppearance";
import { getCollaboratorsByContactId } from "./runtimeIndexes";
import type { GameState } from "./types";

export function toggleMemberFavorite(state: GameState, contactId: string): GameState {
  const member = state.contacts.find(
    (contact) =>
      contact.id === contactId &&
      contact.status === "enrolled",
  );
  if (!member) return state;

  return {
    ...state,
    contacts: state.contacts.map((contact) =>
      contact.id === contactId ? { ...contact, favorite: !contact.favorite } : contact,
    ),
  };
}

export function setMemberAppearance(state: GameState, id: string, appearance: AthleteAppearance): GameState {
  const member = state.contacts.find(contact => contact.id === id);
  if (!member?.favorite || member.status !== "enrolled" || !validAppearance(member, appearance)) return state;
  const student = getCollaboratorsByContactId(state.collaborators).get(id) ?? member;
  if ((appearance.tunic || appearance.blade) && !canChooseColors(student.forms)) return state;

  const updated = { ...member };
  if (appearance.hair || appearance.tunic || appearance.blade) updated.appearance = { ...appearance };
  else delete updated.appearance;
  return { ...state, contacts: state.contacts.map(contact => contact === member ? updated : contact) };
}
