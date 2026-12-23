import { GAME_CONFIG } from "./config";

/** Oltre la soglia la resa totale cresce come la radice della produttività.
 * La stessa riduzione vale per ogni docente, indipendentemente dall'ordine. */
export function getPreparationEfficiency(productivity: number): number {
  const threshold = GAME_CONFIG.athleticPreparationFullYield;
  return productivity <= threshold ? 1 : Math.sqrt(threshold / productivity);
}

/** Nella scelta ordinaria entrano anche i preferiti. Con N candidati e F
 * preferiti, riservare al massimo F/(N+F) dei tiri dà a ciascun preferito
 * al massimo due possibilità per ogni possibilità di un altro atleta. */
export function getPreparationFavoriteChance(candidates: number, favorites: number): number {
  if (!favorites) return 0;
  return Math.min(GAME_CONFIG.athleticPreparationFavoriteChance, favorites / (candidates + favorites));
}
