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

/** Un finale già visto resta nel palmarès. La vecchia scena automatica in attesa
 * non vale una vittoria a R'lyeh e non deve partire alla riapertura. */
export function migrateCthulhuState(state: MigratableState): MigratableState {
  if (state.version !== 119) return state;
  const completed = Boolean(state.finale?.completato);
  const moments = state.moments;
  return {
    ...state,
    version: 120,
    finale: completed ? state.finale : { completato: false },
    ...(Array.isArray(moments?.seen) && Array.isArray(moments?.queue) ? {
      moments: {
        seen: completed ? moments.seen : moments.seen.filter((key) => key !== "finale"),
        queue: moments.queue.filter((key) => key !== "finale"),
      },
    } : {}),
  };
}
