import { getBusinessMultiplier, getFormBonusMultiplier } from "./reputation";
import { isSuperbaTournament } from "./reptileUnlock";
import { getAthleteTournamentStats } from "./athleteStats";
import { isCourseXUnlocked } from "../content/upgrades";
import {
  ARENA_DECISIVENESS,
  createChampionsOpenAthletePairs,
  getEligibleSchoolContacts,
} from "./tournamentSimulation";
import { getAvailableSwords } from "./equipment";
import { GAME_CONFIG } from "./config";
import { TOURNAMENT_DEFINITIONS } from "../content/tournaments";
import { getSchoolYear } from "./calendar";
import { getReptileBarQuality, getReptileBaseResa } from "./reptilePreparation";
import { nextRandom } from "./random";
import type {
  Contact,
  GameState,
  ReptileAthlete,
  ReptileKnockoutStage,
  ReptileBar,
  ReptileMatch,
  ReptileSector,
  ReptileStanding,
  ReptileTeam,
  ReptileTournamentResult,
  TournamentParticipant,
} from "./types";

interface RandomCursor {
  seed: number;
}

interface MutableStanding {
  teamId: string;
  wins: number;
  losses: number;
  pointsFor: number;
  pointsAgainst: number;
  opponents: string[];
}

function clamp(value: number, minimum: number, maximum: number): number {
  return Math.min(maximum, Math.max(minimum, value));
}

function roll(cursor: RandomCursor): number {
  const [value, nextSeed] = nextRandom(cursor.seed);
  cursor.seed = nextSeed;
  return value;
}

function shuffle<T>(cursor: RandomCursor, values: readonly T[]): T[] {
  const result = [...values];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const target = Math.floor(roll(cursor) * (index + 1));
    [result[index], result[target]] = [result[target], result[index]];
  }
  return result;
}

function triangularCondition(cursor: RandomCursor): number {
  return (0.7 + roll(cursor) * 0.6 + (0.7 + roll(cursor) * 0.6)) / 2;
}

function conditionMultiplier(condition: number): number {
  return 0.7 + 0.3 * condition;
}

type StatsOf = (contact: Contact) => ReturnType<typeof getAthleteTournamentStats>;

function toHomeAthlete(contact: Contact, statsOf: StatsOf): ReptileAthlete {
  const stats = statsOf(contact);
  return {
    id: `reptile-athlete-${contact.id}`,
    ownedContactId: contact.id,
    secretLegendaryId: contact.secretLegendaryId,
    firstName: contact.firstName,
    lastName: contact.lastName,
    rarity: contact.rarity,
    arena: stats.arena,
    style: stats.style,
  };
}

/**
 * 14/10/2026 (Andrea): with a base of 300 no external pair can be worth 700. Ordinary
 * athletes stay within ±`REPTILE_FIELD_SPREAD` of the base; the Leggendari Segreti
 * of the Champion's come at the Reptile scale (base 300 against the Champion's 400).
 */
const REPTILE_FIELD_SPREAD = 0.35;

function toReptileScale(participant: TournamentParticipant, value: number): number {
  const base = GAME_CONFIG.reptileStandard;
  if (participant.secretLegendaryId) return value * base / TOURNAMENT_DEFINITIONS.champions.standard;
  return clamp(value, base * (1 - REPTILE_FIELD_SPREAD), base * (1 + REPTILE_FIELD_SPREAD));
}

function toExternalAthlete(
  participant: TournamentParticipant,
  difficultyMultiplier: number,
): ReptileAthlete {
  return {
    id: `reptile-${participant.id}`,
    secretLegendaryId: participant.secretLegendaryId,
    firstName: participant.firstName,
    lastName: participant.lastName,
    rarity: participant.rarity,
    arena: toReptileScale(participant, participant.arenaPreparation) * difficultyMultiplier,
    style: toReptileScale(participant, participant.stylePreparation) * difficultyMultiplier,
  };
}

function createTeam(
  id: string,
  schoolName: string,
  city: string,
  home: boolean,
  athletes: [ReptileAthlete, ReptileAthlete],
  cursor: RandomCursor,
  schoolId?: ReptileTeam["schoolId"],
  specialized = false,
): ReptileTeam {
  let arena = (athletes[0].arena + athletes[1].arena) / 2;
  let style = (athletes[0].style + athletes[1].style) / 2;
  if (specialized) {
    if (roll(cursor) < 0.5) {
      arena *= 1.15;
      style *= 0.85;
    } else {
      arena *= 0.85;
      style *= 1.15;
    }
  }
  return {
    id,
    schoolId,
    schoolName,
    city,
    home,
    athletes,
    arena,
    style,
    condition: triangularCondition(cursor),
    tieBreaker: roll(cursor),
  };
}

function selectHomeContacts(
  eligible: readonly Contact[],
  count: number,
  eventsQuality: number,
  cursor: RandomCursor,
  statsOf: StatsOf,
): Contact[] {
  const ranked = [...eligible].sort((a, b) => {
    const statsA = statsOf(a);
    const statsB = statsOf(b);
    return (statsB.arena + statsB.style) - (statsA.arena + statsA.style);
  });
  if (eventsQuality >= 100) return ranked.slice(0, count);
  const remaining = [...ranked];
  const selected: Contact[] = [];
  while (selected.length < count && remaining.length > 0) {
    const quality = clamp(eventsQuality, 0, 100) / 100;
    const weights = remaining.map((contact) => {
      const rank = ranked.indexOf(contact);
      const strength = ranked.length <= 1 ? 1 : 1 - rank / (ranked.length - 1);
      return 1 + quality * strength * 9;
    });
    const totalWeight = weights.reduce((total, weight) => total + weight, 0);
    let target = roll(cursor) * totalWeight;
    let selectedIndex = 0;
    for (let index = 0; index < weights.length; index += 1) {
      target -= weights[index];
      if (target <= 0) {
        selectedIndex = index;
        break;
      }
    }
    selected.push(remaining.splice(selectedIndex, 1)[0]);
  }
  return selected;
}

function perturbCloseRanks(values: Contact[], cursor: RandomCursor): Contact[] {
  const result = [...values];
  for (let index = 0; index + 1 < result.length; index += 2) {
    if (roll(cursor) < 0.5) [result[index], result[index + 1]] = [result[index + 1], result[index]];
  }
  return result;
}

function createHomeTeams(
  state: GameState,
  homeTeamCount: number,
  eventsQuality: number,
  cursor: RandomCursor,
): ReptileTeam[] {
  // Same roster rules as the other tournaments (15/10/2026): a collaborator's Forms are
  // on the collaborator record, and Corso X counts once it is unlocked.
  const eligible = getEligibleSchoolContacts(state);
  const titlesByContactId = new Map(state.collaborators.map((entry) => [entry.contactId, entry]));
  const courseXUnlocked = isCourseXUnlocked(state.upgrades);
  const statsOf: StatsOf = (contact) => {
    const collaborator = titlesByContactId.get(contact.id);
    return getAthleteTournamentStats(
      contact,
      collaborator?.forms ?? contact.forms,
      courseXUnlocked,
      collaborator,
      getFormBonusMultiplier(state),
    );
  };
  const selected = selectHomeContacts(eligible, homeTeamCount * 2, eventsQuality, cursor, statsOf)
    .sort((a, b) => {
      const statsA = statsOf(a);
      const statsB = statsOf(b);
      return (statsB.arena + statsB.style) - (statsA.arena + statsA.style);
    });
  // 14/10/2026 (Andrea): our pairs at full strength like everybody else's, the two
  // strongest together, then the next two, and so on (no more strongest + weakest).
  const ranked = perturbCloseRanks(selected, cursor);
  return Array.from({ length: Math.floor(ranked.length / 2) }, (_, index) => createTeam(
    `reptile-home-${index}-${cursor.seed >>> 0}`,
    state.school.name,
    state.school.city,
    true,
    [toHomeAthlete(ranked[2 * index], statsOf), toHomeAthlete(ranked[2 * index + 1], statsOf)],
    cursor,
  ));
}

/**
 * Andrea, 14/10/2026: only our victories make the field stronger, +10% each; Fama and
 * the Superba do not (Fama brings more teams and prizes, and a harder organisation).
 * The Chronicles are the hard cap: never above their level.
 */
export function getReptileDifficultyMultiplier(state: Pick<GameState, "tournaments">): number {
  return Math.min(
    1.1 ** state.tournaments.reptile.victories,
    TOURNAMENT_DEFINITIONS.chronicles.standard / GAME_CONFIG.reptileStandard,
  );
}

function createExternalTeams(
  state: GameState,
  count: number,
  cursor: RandomCursor,
): ReptileTeam[] {
  if (count <= 0) return [];
  const generated = createChampionsOpenAthletePairs(state, count, cursor.seed, GAME_CONFIG.reptileStandard);
  cursor.seed = generated.nextSeed;
  const difficultyMultiplier = getReptileDifficultyMultiplier(state);
  const teams: ReptileTeam[] = [];
  for (let index = 0; index < count; index += 1) {
    const [first, second] = generated.pairs[index];
    teams.push(createTeam(
      `reptile-external-${index}-${cursor.seed >>> 0}`,
      first.schoolName,
      first.city,
      false,
      [
        toExternalAthlete(first, difficultyMultiplier),
        toExternalAthlete(second, difficultyMultiplier),
      ],
      cursor,
      first.schoolId,
      true,
    ));
  }
  return teams;
}

function simulateMatch(
  teamA: ReptileTeam,
  teamB: ReptileTeam,
  phase: ReptileMatch["phase"],
  round: number,
  cursor: RandomCursor,
  index: number,
): ReptileMatch {
  const combinedA = (teamA.arena + teamA.style) / 2;
  const combinedB = (teamB.arena + teamB.style) / 2;
  let scoreA = 0;
  let scoreB = 0;
  while (scoreA < 3 && scoreB < 3) {
    const poweredA = (combinedA * (0.95 + roll(cursor) * 0.1)) ** ARENA_DECISIVENESS *
      conditionMultiplier(teamA.condition);
    const poweredB = (combinedB * (0.95 + roll(cursor) * 0.1)) ** ARENA_DECISIVENESS *
      conditionMultiplier(teamB.condition);
    const chanceA = clamp(poweredA / (poweredA + poweredB), 0.05, 0.95);
    if (roll(cursor) < chanceA) scoreA += 1;
    else scoreB += 1;
  }
  return {
    id: `reptile-match-${phase}-${round}-${index}-${cursor.seed >>> 0}`,
    phase,
    round,
    teamAId: teamA.id,
    teamBId: teamB.id,
    scoreA,
    scoreB,
    winnerId: scoreA === 3 ? teamA.id : teamB.id,
  };
}

function pairSwissRound(
  teams: readonly ReptileTeam[],
  standings: Map<string, MutableStanding>,
  played: ReadonlySet<string>,
  cursor: RandomCursor,
  firstRound: boolean,
): [ReptileTeam, ReptileTeam][] {
  const ordered = firstRound
    ? shuffle(cursor, teams)
    : [...teams].sort((a, b) => {
        const standingA = standings.get(a.id)!;
        const standingB = standings.get(b.id)!;
        return standingB.wins - standingA.wins ||
          (standingB.pointsFor - standingB.pointsAgainst) -
            (standingA.pointsFor - standingA.pointsAgainst) ||
          b.tieBreaker - a.tieBreaker;
      });
  const candidatePenalty = (first: ReptileTeam, candidate: ReptileTeam) => {
      const sameSchool = first.schoolName === candidate.schoolName && first.city === candidate.city;
      const recordDifference = Math.abs(
        standings.get(first.id)!.wins - standings.get(candidate.id)!.wins,
      );
      const pointDifference = Math.abs(
        (standings.get(first.id)!.pointsFor - standings.get(first.id)!.pointsAgainst) -
          (standings.get(candidate.id)!.pointsFor - standings.get(candidate.id)!.pointsAgainst),
      );
      return (firstRound ? (sameSchool ? 100_000 : 0) : recordDifference * 100_000) +
        (!firstRound && sameSchool ? 10_000 : 0) + pointDifference;
  };

  const pairWithoutRematches = (
    remaining: readonly ReptileTeam[],
  ): [ReptileTeam, ReptileTeam][] | undefined => {
    if (remaining.length === 0) return [];
    const first = remaining[0];
    const candidates = remaining.slice(1)
      .filter((candidate) => !played.has([first.id, candidate.id].sort().join("|")))
      .sort((a, b) => candidatePenalty(first, a) - candidatePenalty(first, b));
    for (const candidate of candidates) {
      const tail = remaining.filter((team) => team !== first && team !== candidate);
      const pairedTail = pairWithoutRematches(tail);
      if (pairedTail) return [[first, candidate], ...pairedTail];
    }
    return undefined;
  };

  const rematchFree = pairWithoutRematches(ordered);
  if (rematchFree) return rematchFree;

  const remaining = [...ordered];
  const fallbackPairs: [ReptileTeam, ReptileTeam][] = [];
  while (remaining.length >= 2) {
    const first = remaining.shift()!;
    let bestIndex = 0;
    let bestPenalty = Infinity;
    for (let index = 0; index < remaining.length; index += 1) {
      const candidate = remaining[index];
      const rematchPenalty = played.has([first.id, candidate.id].sort().join("|"))
        ? 1_000_000
        : 0;
      const penalty = rematchPenalty + candidatePenalty(first, candidate);
      if (penalty < bestPenalty) {
        bestPenalty = penalty;
        bestIndex = index;
      }
    }
    fallbackPairs.push([first, remaining.splice(bestIndex, 1)[0]]);
  }
  return fallbackPairs;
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

function buildStandings(
  mutable: ReadonlyMap<string, MutableStanding>,
  directWinner: ReadonlyMap<string, string>,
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

const BRACKET_SEED_ORDER = [1, 16, 8, 9, 4, 13, 5, 12, 2, 15, 7, 10, 3, 14, 6, 11];

function playKnockoutRound(
  ids: readonly string[],
  stage: ReptileKnockoutStage,
  round: number,
  teamsById: ReadonlyMap<string, ReptileTeam>,
  cursor: RandomCursor,
  matches: ReptileMatch[],
): { winners: string[]; losers: string[] } {
  const winners: string[] = [];
  const losers: string[] = [];
  for (let index = 0; index < ids.length; index += 2) {
    const teamA = teamsById.get(ids[index])!;
    const teamB = teamsById.get(ids[index + 1])!;
    const match = simulateMatch(teamA, teamB, stage, round, cursor, matches.length);
    matches.push(match);
    winners.push(match.winnerId);
    losers.push(match.winnerId === teamA.id ? teamB.id : teamA.id);
  }
  return { winners, losers };
}

export interface ReptileResaBreakdown {
  sectorQualities: Partial<Record<ReptileSector, number>>;
  homeTeamCount: number;
  baseResa: number;
  minigameBonusPercent: number;
  requiredSwords: number;
  freeSwords: number;
  missingSwords: number;
  resa: number;
}

/**
 * Resa of the tournament day: the bars' average, raised by the «giornata
 * degli imprevisti» (cap 100), then cut for every sword missing among the free
 * ones (up to −50% with none at all).
 */
export function projectReptileDay(
  teamCount: number,
  freeSwords: number,
  eligibleCount: number,
  baseResa: number,
  minigameBonusPercent: number,
) {
  const requiredSwords = teamCount * 2;
  const missingSwords = Math.max(0, requiredSwords - freeSwords);
  const boosted = Math.min(100, baseResa * (1 + minigameBonusPercent / 100));
  const resa = clamp(boosted * (1 - GAME_CONFIG.reptileMaxSwordMalus * missingSwords / requiredSwords), 0, 100);
  const maximumHomeTeams = Math.min(Math.floor(eligibleCount / 2), teamCount / 2);
  const requestedHomeTeams = Math.floor(2 + (teamCount / 2 - 2) * resa / 100);
  return {
    homeTeamCount: Math.max(0, Math.min(maximumHomeTeams, requestedHomeTeams)),
    baseResa,
    minigameBonusPercent,
    requiredSwords,
    freeSwords,
    missingSwords,
    resa,
  };
}

export function getReptileResa(state: GameState): ReptileResaBreakdown | undefined {
  const edition = state.tournaments.reptile.activeEdition;
  if (!edition) return undefined;
  const sectorQualities = Object.fromEntries(
    (Object.entries(edition.bars) as [ReptileSector, ReptileBar][])
      .map(([sector, bar]) => [sector, getReptileBarQuality(bar)]),
  ) as Partial<Record<ReptileSector, number>>;
  return {
    sectorQualities,
    ...projectReptileDay(
      edition.teamCount, getAvailableSwords(state.equipment), getEligibleSchoolContacts(state).length,
      getReptileBaseResa(edition), edition.minigame.status === "completed" ? edition.minigame.bonusPercent : 0,
    ),
  };
}

export function simulateReptileTournament(
  state: GameState,
  now: number,
): { result: ReptileTournamentResult; nextSeed: number } | undefined {
  const edition = state.tournaments.reptile.activeEdition;
  const resaBreakdown = getReptileResa(state);
  if (!edition || !resaBreakdown) return undefined;
  const cursor: RandomCursor = { seed: state.randomSeed };
  const { resa, homeTeamCount } = resaBreakdown;
  const homeTeams = createHomeTeams(state, homeTeamCount, resa, cursor);
  const externalTeams = createExternalTeams(state, edition.teamCount - homeTeams.length, cursor);
  const teams = shuffle(cursor, [...homeTeams, ...externalTeams]);
  const teamsById = new Map(teams.map((team) => [team.id, team]));
  const standings = new Map<string, MutableStanding>(teams.map((team) => [team.id, {
    teamId: team.id,
    wins: 0,
    losses: 0,
    pointsFor: 0,
    pointsAgainst: 0,
    opponents: [],
  }] as [string, MutableStanding]));
  const played = new Set<string>();
  const directWinner = new Map<string, string>();
  const matches: ReptileMatch[] = [];
  const swissRounds = Math.max(5, Math.log2(edition.teamCount));
  for (let round = 1; round <= swissRounds; round += 1) {
    const pairs = pairSwissRound(teams, standings, played, cursor, round === 1);
    for (const [teamA, teamB] of pairs) {
      const match = simulateMatch(teamA, teamB, "swiss", round, cursor, matches.length);
      matches.push(match);
      const standingA = standings.get(teamA.id)!;
      const standingB = standings.get(teamB.id)!;
      standingA.pointsFor += match.scoreA;
      standingA.pointsAgainst += match.scoreB;
      standingB.pointsFor += match.scoreB;
      standingB.pointsAgainst += match.scoreA;
      standingA.opponents.push(teamB.id);
      standingB.opponents.push(teamA.id);
      standings.get(match.winnerId)!.wins += 1;
      standings.get(match.winnerId === teamA.id ? teamB.id : teamA.id)!.losses += 1;
      const pairingKey = [teamA.id, teamB.id].sort().join("|");
      played.add(pairingKey);
      directWinner.set(pairingKey, match.winnerId);
    }
  }
  const finalStandings = buildStandings(standings, directWinner, teamsById);
  const top16TeamIds = finalStandings.slice(0, 16).map((entry) => entry.teamId);
  const bracket = BRACKET_SEED_ORDER.map((seed) => top16TeamIds[seed - 1]);
  const round16 = playKnockoutRound(bracket, "round16", swissRounds + 1, teamsById, cursor, matches);
  const quarters = playKnockoutRound(round16.winners, "quarterfinal", swissRounds + 2, teamsById, cursor, matches);
  const semifinals = playKnockoutRound(quarters.winners, "semifinal", swissRounds + 3, teamsById, cursor, matches);
  const final = playKnockoutRound(semifinals.winners, "final", swissRounds + 4, teamsById, cursor, matches);
  const bronze = playKnockoutRound(semifinals.losers, "bronze", swissRounds + 4, teamsById, cursor, matches);

  const usedSchoolSwords = Math.min(resaBreakdown.requiredSwords, resaBreakdown.freeSwords);
  const fameBefore = state.tournaments.reptile.fameXp;
  const fameDelta = Math.round(resa * 10 - 500);
  const result: ReptileTournamentResult = {
    id: edition.id,
    schoolYear: getSchoolYear(state.school.currentMonth),
    completedAt: now,
    teamCount: edition.teamCount,
    swissRounds,
    teams,
    matches,
    standings: finalStandings,
    top16TeamIds,
    podiumTeamIds: [final.winners[0], final.losers[0], bronze.winners[0], bronze.losers[0]],
    sectorQualities: resaBreakdown.sectorQualities,
    baseResa: Math.round(resaBreakdown.baseResa),
    minigameBonusPercent: resaBreakdown.minigameBonusPercent,
    resa: Math.round(resa),
    economy: {
      venueCost: GAME_CONFIG.reptileVenueCost,
      gadgetGross: Math.round(
        edition.teamCount * GAME_CONFIG.reptileMaximumGadgetGrossPerTeam * resa / 100 * getBusinessMultiplier(state),
      ),
      requiredSwords: resaBreakdown.requiredSwords,
      usedSchoolSwords,
      missingSwords: resaBreakdown.missingSwords,
      swordWear: usedSchoolSwords * GAME_CONFIG.reptileSwordWear,
      followersGained: Math.floor(edition.teamCount * resa / 100),
      fameDelta,
      fameBefore,
      fameAfter: clamp(fameBefore + fameDelta, 0, 3_000),
    },
    difficultyMultiplier: getReptileDifficultyMultiplier(state),
    superba: isSuperbaTournament(state),
  };
  return { result, nextSeed: cursor.seed };
}
