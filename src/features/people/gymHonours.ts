import type { TournamentLevel, TournamentState } from "../../game/types";

export type GymPrize = TournamentLevel | "cthulhu" | "reptile";

// I risultati dettagliati scadono dopo due stagioni. I titoli della scuola
// restano, mentre la vittoria su Cthulhu segue la carriera del giocatore.
export function gymHonours(tournaments: TournamentState, cthulhuWins: number): Set<GymPrize> {
  const won = new Set<GymPrize>();
  // Allo Scolastico tutti i partecipanti appartengono alla scuola.
  if (tournaments.firstSchoolTournamentMonth !== undefined) won.add("school");
  if (tournaments.academyTitlesCurrentSchool) won.add("academy");
  if (tournaments.nationalTitlesCurrentSchool) won.add("national");
  if (tournaments.championsVictoryCurrentSchool) won.add("champions");
  if (tournaments.chroniclesVictoryCurrentSchool) won.add("chronicles");
  if (tournaments.reptile.victories > 0) won.add("reptile");
  if (cthulhuWins > 0) won.add("cthulhu");
  // Per le edizioni salvate prima dei contatori bastano Arena o Stile.
  for (const result of tournaments.results) {
    if (won.has(result.level)) continue;
    if (result.participants.some((p) => p.ownedContactId &&
        (p.id === result.arenaRanking[0] || p.id === result.styleRanking[0]))) won.add(result.level);
  }
  return won;
}
