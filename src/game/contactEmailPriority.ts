import type { GameState } from "./types";

/**
 * La priorità della prossima email, scelta dal giocatore dalla lista
 * contatti: un solo contatto alla volta, e solo tra quelli ancora da
 * contattare. Vince sulla priorità automatica (ultra-rari e leggendari
 * nella prima scuola) perché è una scelta esplicita.
 */
export function setContactEmailPriority(state: GameState, contactId: string): GameState {
  const contact = state.contacts.find(
    (candidate) => candidate.id === contactId && candidate.status === "available",
  );
  if (!contact) return state;

  return {
    ...state,
    contacts: state.contacts.map((candidate) => {
      if (candidate.id === contactId) return { ...candidate, prioritizedForEmail: true };
      return candidate.prioritizedForEmail
        ? { ...candidate, prioritizedForEmail: false }
        : candidate;
    }),
  };
}
