import type { MigratableState } from "./types";

/*
 * v119 (09/12/2026): finale «L'Ordine completo» (§ 17.7): lo stato del finale
 * è di carriera e sopravvive al prestigio; i salvataggi vecchi partono con il
 * finale non completato e mai sbloccato.
 */
export function migrateFinaleState(state: MigratableState): MigratableState {
  if (state.version !== 118) return state;
  return {
    ...state,
    version: 119,
    finale: state.finale ?? { completato: false },
  };
}
