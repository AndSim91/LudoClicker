import {
  getEverEnrolledLegendaryIds,
  getSecretLegendariesRecruitedCount,
} from "../content/achievements";
import type { FinaleState, GameState } from "./types";

/*
 * Finale «L'Ordine completo» (§ 17.7 del Game Design Document): si sblocca in
 * carriera — non in una singola scuola — quando sono veri tutti e tre i
 * requisiti. I conteggi sono gli stessi dei traguardi (§ 26), così finale e
 * trofei non possono divergere.
 */

/** Scuole fondate (traguardo «Il Network delle Onde», soglie 1 / 5 / 10). */
export const FINALE_REQUIRED_SCHOOLS = 20;
/** Leggendari iscritti almeno una volta (traguardo «Collezionista di leggende», soglie 5 / 15 / 22). */
export const FINALE_REQUIRED_LEGENDARIES = 22;
/** Leggendari Segreti reclutati (traguardo «Cacciatore di Segreti», soglie 1 / 5 / 14). */
export const FINALE_REQUIRED_SECRET_LEGENDARIES = 14;

export interface FinaleRequirements {
  schools: number;
  legendaries: number;
  secretLegendaries: number;
  schoolsMet: boolean;
  legendariesMet: boolean;
  secretLegendariesMet: boolean;
  unlocked: boolean;
}

/** Stato del finale di un salvataggio; assente prima della v119: mai sbloccato. */
export function getFinaleState(state: GameState): FinaleState {
  return state.finale ?? { completato: false };
}

/** I tre conteggi e se ognuno ha raggiunto la sua soglia. */
export function getFinaleRequirements(state: GameState): FinaleRequirements {
  const schools = state.network.schoolCount;
  const legendaries = getEverEnrolledLegendaryIds(state).size;
  const secretLegendaries = getSecretLegendariesRecruitedCount(state);
  const schoolsMet = schools >= FINALE_REQUIRED_SCHOOLS;
  const legendariesMet = legendaries >= FINALE_REQUIRED_LEGENDARIES;
  const secretLegendariesMet = secretLegendaries >= FINALE_REQUIRED_SECRET_LEGENDARIES;
  return {
    schools,
    legendaries,
    secretLegendaries,
    schoolsMet,
    legendariesMet,
    secretLegendariesMet,
    unlocked: schoolsMet && legendariesMet && secretLegendariesMet,
  };
}

/** I tre requisiti del finale sono soddisfatti (in carriera, non per scuola). */
export function isOrdineCompletoUnlocked(state: GameState): boolean {
  return getFinaleRequirements(state).unlocked;
}

/**
 * Segna la prima volta che i requisiti sono soddisfatti, con il tempo di
 * gioco di quel momento. Non fa nulla — e restituisce lo stesso stato — se
 * sono già stati segnati o se i requisiti non sono soddisfatti: la funzione
 * è pura e non cambia l'impronta di una partita senza finale.
 */
export function refreshFinaleUnlocked(state: GameState, now: number): GameState {
  const finale = getFinaleState(state);
  if (finale.sbloccatoAt !== undefined) return state;
  if (!isOrdineCompletoUnlocked(state)) return state;
  return { ...state, finale: { ...finale, sbloccatoAt: now } };
}
