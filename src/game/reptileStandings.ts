import type { ReptileMatch, ReptileStanding, ReptileTeam } from "./types";

interface MutableStanding {
  teamId: string;
  wins: number;
  losses: number;
  pointsFor: number;
  pointsAgainst: number;
  opponents: string[];
}

/** Both the simulation and its replay accumulate the very same tiebreakers. */
export function createSwissTable(teams: readonly ReptileTeam[]) {
  const standings = new Map<string, MutableStanding>(teams.map((team) => [team.id, {
    teamId: team.id,
    wins: 0,
    losses: 0,
    pointsFor: 0,
    pointsAgainst: 0,
    opponents: [],
  }]));
  return { standings, directWinner: new Map<string, string>() };
}

export type SwissTable = ReturnType<typeof createSwissTable>;

export function recordSwissMatch({ standings, directWinner }: SwissTable, match: ReptileMatch) {
  const standingA = standings.get(match.teamAId)!;
  const standingB = standings.get(match.teamBId)!;
  standingA.pointsFor += match.scoreA;
  standingA.pointsAgainst += match.scoreB;
  standingB.pointsFor += match.scoreB;
  standingB.pointsAgainst += match.scoreA;
  standingA.opponents.push(match.teamBId);
  standingB.opponents.push(match.teamAId);
  standings.get(match.winnerId)!.wins += 1;
  standings.get(match.winnerId === match.teamAId ? match.teamBId : match.teamAId)!.losses += 1;
  const pairingKey = [match.teamAId, match.teamBId].sort().join("|");
  directWinner.set(pairingKey, match.winnerId);
}

function compareFinalStandings(
  a: MutableStanding,
  b: MutableStanding,
  standings: ReadonlyMap<string, MutableStanding>,
  directWinner: ReadonlyMap<string, string>,
  teamsById: ReadonlyMap<string, ReptileTeam>,
): number {
  const buchholzA = a.opponents.reduce((total, id) => total + standings.get(id)!.wins, 0);
  const buchholzB = b.opponents.reduce((total, id) => total + standings.get(id)!.wins, 0);
  const direct = directWinner.get([a.teamId, b.teamId].sort().join("|"));
  return b.wins - a.wins ||
    buchholzB - buchholzA ||
    (b.pointsFor - b.pointsAgainst) - (a.pointsFor - a.pointsAgainst) ||
    (direct === a.teamId ? -1 : direct === b.teamId ? 1 : 0) ||
    teamsById.get(b.teamId)!.tieBreaker - teamsById.get(a.teamId)!.tieBreaker;
}

export function rankSwissTeams(
  { standings: mutable, directWinner }: SwissTable,
  teamsById: ReadonlyMap<string, ReptileTeam>,
): ReptileStanding[] {
  return [...mutable.values()]
    .sort((a, b) => compareFinalStandings(a, b, mutable, directWinner, teamsById))
    .map((entry, index) => ({
      rank: index + 1,
      teamId: entry.teamId,
      wins: entry.wins,
      losses: entry.losses,
      pointsFor: entry.pointsFor,
      pointsAgainst: entry.pointsAgainst,
      opponentsWins: entry.opponents.reduce((total, id) => total + mutable.get(id)!.wins, 0),
      qualified: index < 16,
    }));
}
