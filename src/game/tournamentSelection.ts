import type {
  Contact, TournamentParticipant, TournamentQualifier, TournamentResult, TournamentSeasonScore,
} from "./types";
import type { QualificationDestination, QualificationSlotCount } from "./tournamentQualification";
import { estimatePlacements } from "./tournamentSeasonEstimate";

type RatedLevel = "school" | "academy" | "national";
type Rankings = Pick<TournamentResult, "participants" | "arenaRanking" | "styleRanking">;

const bonuses = {
  school: [15, 10, 5],
  academy: [45, 30, 15],
  national: [75, 50, 25],
};

/** ITR §42. Il bonus podio si somma alla quota di piazzamento in ciascuna disciplina. */
export function ratingPoints(level: RatedLevel, fieldSize: number, position: number): number {
  const weight = level === "national" ? 2 : 0.5;
  const base = 1 + weight * (Math.min(fieldSize + 1, 65) - position);
  return Math.max(1, base) + (bonuses[level][position - 1] ?? 0);
}

function pointsFor(level: RatedLevel, result: Rankings | undefined) {
  const points = new Map<string, number>();
  if (!result) return points;
  const byId = new Map(result.participants.map((p) => [p.id, p.ownedContactId ?? p.id]));
  for (const ranking of [result.arenaRanking, result.styleRanking]) {
    ranking.forEach((id, index) => {
      const key = byId.get(id);
      if (!key) return;
      points.set(key, (points.get(key) ?? 0) + ratingPoints(level, result.participants.length, index + 1));
    });
  }
  return points;
}

function earlierPoints(
  level: "school" | "academy", result: TournamentResult | undefined, season: number,
  participants: readonly TournamentParticipant[],
) {
  const points = pointsFor(level, result);
  const missing = participants.filter((p) => !p.ownedContactId && !points.has(p.id));
  const estimates = estimatePlacements(missing, season, level, result);
  return (athlete: TournamentParticipant) => {
    const estimate = estimates.get(athlete.id);
    if (!estimate) return { points: points.get(athlete.ownedContactId ?? athlete.id) ?? 0 };
    const { fieldSize, arena, style } = estimate;
    return {
      points: ratingPoints(level, fieldSize, arena) + ratingPoints(level, fieldSize, style),
      estimate,
    };
  };
}

export function seasonScoresForNationals(
  results: readonly TournamentResult[],
  season: number,
  national: Rankings,
): TournamentSeasonScore[] {
  const earlier = (level: RatedLevel) => results.find((r) => r.season === season && r.level === level);
  const schoolPoints = earlierPoints("school", earlier("school"), season, national.participants);
  const academyPoints = earlierPoints("academy", earlier("academy"), season, national.participants);
  const nationalPoints = pointsFor("national", national);
  return national.participants.map((athlete) => {
    const school = schoolPoints(athlete);
    const academy = academyPoints(athlete);
    const score = nationalPoints.get(athlete.ownedContactId ?? athlete.id) ?? 0;
    return {
      participantId: athlete.id, school: school.points, academy: academy.points, national: score,
      total: school.points + academy.points + score,
      ...(school.estimate || academy.estimate ? {
        estimated: true, placements: { school: school.estimate, academy: academy.estimate },
      } : {}),
    };
  });
}

export function selectQualifiers(
  result: Rankings,
  slots: QualificationSlotCount,
  invites: readonly TournamentParticipant[],
  seasonScores?: readonly TournamentSeasonScore[],
): TournamentQualifier[] {
  const { arenaRanking, styleRanking } = result;
  const athletes = new Map(result.participants.map((p) => [p.id, p]));
  const style = new Map(styleRanking.map((id, i) => [id, i + 1]));
  const invited = new Set(invites.map((p) => p.ownedContactId));
  const selected = new Set<string>();
  const qualifiers: TournamentQualifier[] = [];
  function admit(entry: TournamentQualifier) {
    const { participantId: id } = entry;
    const participant = athletes.get(id);
    if (!participant || selected.has(id) || qualifiers.length >= slots) return;
    if (participant.ownedContactId && invited.has(participant.ownedContactId)) return;
    selected.add(id);
    qualifiers.push({ ...entry, ownedContactId: participant.ownedContactId });
  }
  admit({ participantId: arenaRanking[0], source: "arena", rankingPosition: 1, repechage: false });
  const styleIndex = styleRanking[0] === arenaRanking[0] ? 1 : 0;
  admit({ participantId: styleRanking[styleIndex], source: "style", rankingPosition: styleIndex + 1, repechage: false });

  const totals = new Map(seasonScores?.map((row) => [row.participantId, row.total]));
  const candidates = arenaRanking.map((participantId, index) => ({
    participantId, arenaPosition: index + 1, stylePosition: style.get(participantId)!,
  }));
  candidates.sort((a, b) => {
    const difference = seasonScores
      ? totals.get(b.participantId)! - totals.get(a.participantId)!
      : (a.arenaPosition + a.stylePosition) - (b.arenaPosition + b.stylePosition);
    return difference || a.stylePosition - b.stylePosition;
  });
  for (const candidate of candidates) {
    if (qualifiers.length === slots) break;
    admit({ ...candidate, source: seasonScores ? "season" : "combined" });
  }
  return qualifiers;
}

/** Il diritto appartiene a un atleta della scuola e vale solo alla successiva edizione dello stesso livello. */
export function returningPodiums(
  results: readonly TournamentResult[],
  level: QualificationDestination,
  season: number,
  contacts: readonly Contact[],
): TournamentParticipant[] {
  const previous = results.find((entry) => entry.level === level && entry.season === season - 1);
  if (!previous) return [];
  const enrolled = new Set(contacts.filter((c) => c.status === "enrolled").map((c) => c.id));
  const byId = new Map(previous.participants.map((p) => [p.id, p]));
  const returning = new Map<string, TournamentParticipant>();
  for (const entry of [...previous.arenaPodium, ...previous.stylePodium]) {
    const athlete = byId.get(entry.participantId);
    if (athlete?.ownedContactId && enrolled.has(athlete.ownedContactId)) {
      returning.set(athlete.ownedContactId, athlete);
    }
  }
  return [...returning.values()];
}
