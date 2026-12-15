import { getReptileAthleteBonus } from "../../game/reptileFlow";
import { createSwissTable, rankSwissTeams, recordSwissMatch } from "../../game/reptileStandings";
import type { ReptileKnockoutStage, ReptileMatch, ReptileTeam, ReptileTournamentResult } from "../../game/types";

const FINALS = [
  ["round16", "Ottavi di finale"],
  ["quarterfinal", "Quarti di finale"],
  ["semifinal", "Semifinali"],
  ["bronze", "Finale per il bronzo"],
  ["final", "Finale"],
] as const;

export type DayFrame =
  | { section: "Apertura" | "Podio"; ms: number }
  | { section: "Gironi"; ms: number; round: number }
  | { section: "Finali"; ms: number; phase: ReptileKnockoutStage; title: string };

export function dayFrames(rounds: number): DayFrame[] {
  return [
    { section: "Apertura", ms: 4600 },
    ...Array.from({ length: rounds }, (_, i) => ({
      section: "Gironi" as const, round: i + 1, ms: i + 1 === rounds ? 3400 : 1800,
    })),
    ...FINALS.map(([phase, title]) => ({
      section: "Finali" as const, phase, title, ms: phase === "final" ? 4200 : 2700,
    })),
    { section: "Podio", ms: 0 },
  ];
}

export type DayTeams = ReadonlyMap<string, ReptileTeam>;

/** Never use a later result to choose the leaders of an earlier round. */
export function swissStandings(result: ReptileTournamentResult, teams: DayTeams, round: number) {
  if (round === result.swissRounds) return result.standings;
  const table = createSwissTable(result.teams);
  for (const match of result.matches) {
    if (match.phase === "swiss" && match.round <= round) recordSwissMatch(table, match);
  }
  return rankSwissTeams(table, teams);
}

export function involves(match: ReptileMatch, id: string) {
  return match.teamAId === id || match.teamBId === id;
}

/** Follow the best remaining home seed. A later winner must not influence the choice. */
export function spotlightMatch(matches: ReptileMatch[], teams: DayTeams, order: readonly string[]) {
  for (const id of order) {
    if (!teams.get(id)?.home) continue;
    const match = matches.find((entry) => involves(entry, id));
    if (match) return match;
  }
  return matches[0];
}

/** Knockout rounds have no exact places below fourth. Preserve the Swiss order within each group. */
export function homeResults(result: ReptileTournamentResult) {
  const teams = new Map(result.teams.map((team) => [team.id, team]));
  const quarters = result.matches.filter((match) => match.phase === "quarterfinal");
  return result.standings.flatMap(({ teamId, rank, qualified }) => {
    const team = teams.get(teamId);
    if (!team?.home) return [];
    const podium = result.podiumTeamIds.indexOf(teamId);
    const stage = podium >= 0 ? podium : quarters.some((match) => involves(match, teamId)) ? 4 : qualified ? 5 : 6;
    const place = ["1° posto", "2° posto", "3° posto", "4° posto", "Quarti", "Ottavi", `${rank}ª ai gironi`][stage];
    return [{ team, stage, place, bonus: getReptileAthleteBonus(result, teamId) }];
  }).sort((a, b) => a.stage - b.stage);
}
