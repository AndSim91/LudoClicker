import { SUPERBA_EDITIONS } from "../content/superbaEditions";
import { getCareer, getSchoolSuperbaWins, isHomeWinner } from "./career";
import type { GameState } from "./types";

function editionAt(wins: number) {
  return SUPERBA_EDITIONS[Math.min(wins, SUPERBA_EDITIONS.length - 1)];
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
    const edition = entry.superba
      ? SUPERBA_EDITIONS.find((item) => item.year === entry.logoYear) ?? editionAt(wins)
      : undefined;
    if (entry.superba && home) wins++;
    return { entry, home, edition };
  });
}
