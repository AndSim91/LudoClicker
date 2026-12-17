import { SUPERBA_EDITIONS } from "../content/superbaEditions";
import { getCareer, getSchoolSuperbaWins, isHomeWinner } from "./career";
import type { GameState, ReptileHallEntry } from "./types";

function editionAt(wins: number) {
  return SUPERBA_EDITIONS[Math.min(wins, SUPERBA_EDITIONS.length - 1)];
}

function editionOf(entry: ReptileHallEntry, previousWins: number) {
  if (!entry.superba) return undefined;
  return SUPERBA_EDITIONS.find(item => item.year === entry.logoYear) ?? editionAt(previousWins);
}

export function getSuperbaWins(state: GameState) {
  return (getCareer(state).previousSuperbaWins ?? 0) + getSchoolSuperbaWins(state);
}

/** Vale per la prossima gara, anche dopo aver fondato una nuova scuola. */
export function currentSuperbaEdition(state: GameState) {
  return editionAt(getSuperbaWins(state));
}

/** L'albo è in ordine cronologico. Nei vecchi salvataggi si risale al logo
 * contando solo le vittorie precedenti alla gara, prima di invertire l'elenco. */
export function getReptileArchive(state: GameState) {
  let wins = getCareer(state).previousSuperbaWins ?? 0;
  return state.tournaments.reptile.hall.map((entry) => {
    const home = isHomeWinner(entry, state.school.name);
    const edition = editionOf(entry, wins);
    if (entry.superba && home) wins++;
    return { entry, home, edition };
  });
}

/** Un solo premio per scuola. La trasformazione in Superba non rinomina i titoli precedenti. */
export function firstReptileVictory(state: GameState) {
  const entry = state.tournaments.reptile.hall.find(item => isHomeWinner(item, state.school.name));
  if (!entry) return undefined;
  return { entry, edition: editionOf(entry, getCareer(state).previousSuperbaWins ?? 0) };
}
