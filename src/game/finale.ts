import { CONSTELLATION_PRESTIGES, getLitStars } from "../content/constellation";
import { SECRET_LEGENDARY_IDS } from "../content/secretLegendaries";
import { getDiscoveredLegendaryIds } from "./legendaryDiscovery";
import type { FinaleState, GameState } from "./types";

export const FINALE_REQUIRED_SCHOOLS = CONSTELLATION_PRESTIGES;
export const FINALE_REQUIRED_SECRET_LEGENDARIES = SECRET_LEGENDARY_IDS.length;

export function getFinaleState(state: GameState): FinaleState {
  return state.finale ?? { completato: false };
}

/** Contano le schede complete del Ludodex, incluse le due scoperte solo con una vittoria. */
export function getFinaleRequirements(state: GameState) {
  const schools = state.network.schoolCount ?? 0;
  const discovered = getDiscoveredLegendaryIds(state);
  const secretLegendaries = SECRET_LEGENDARY_IDS.filter((id) => discovered.has(id)).length;
  return {
    schools,
    stars: getLitStars(schools),
    secretLegendaries,
    unlocked: schools >= FINALE_REQUIRED_SCHOOLS && secretLegendaries === FINALE_REQUIRED_SECRET_LEGENDARIES,
  };
}

export function isOrdineCompletoUnlocked(state: GameState): boolean {
  return state.network.schoolCount >= FINALE_REQUIRED_SCHOOLS && getFinaleRequirements(state).unlocked;
}

export function refreshFinaleUnlocked(state: GameState, now: number): GameState {
  const finale = getFinaleState(state);
  if (finale.sbloccatoAt !== undefined || !isOrdineCompletoUnlocked(state)) return state;
  return { ...state, finale: { ...finale, sbloccatoAt: now } };
}
