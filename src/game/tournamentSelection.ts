import type {
  Contact, TournamentParticipant, TournamentQualifier, TournamentResult, TournamentSeasonScore,
} from "./types";
import type { QualificationDestination, QualificationSlotCount } from "./tournamentQualification";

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

function earlierPoints(level: "school" | "academy", result: TournamentResult | undefined) {
  const points = pointsFor(level, result);
  // Gli avversari delle altre accademie arrivano al Nazionale senza uno storico locale.
  // Usiamo la mediana dei qualificati ordinari per non attribuire loro due gare da zero.
  const samples = (result?.qualifiers ?? [])
    .map((q) => points.get(q.ownedContactId ?? q.participantId))
    .filter((value) => value !== undefined)
    .sort((a, b) => a - b);
  const middle = Math.floor(samples.length / 2);
  const median = samples.length % 2 ? samples[middle] : samples.length
    ? (samples[middle - 1] + samples[middle]) / 2 : 0;
  return { points, median };
}

export function seasonScoresForNationals(
  results: readonly TournamentResult[],
  season: number,
  national: Rankings,
): TournamentSeasonScore[] {
  const earlier = (level: RatedLevel) => results.find((r) => r.season === season && r.level === level);
  const schoolPoints = earlierPoints("school", earlier("school"));
  const academyPoints = earlierPoints("academy", earlier("academy"));
  const nationalPoints = pointsFor("national", national);
  return national.participants.map(({ id, ownedContactId }) => {
    // Gli avversari generati per una sola gara non ereditano risultati da eventuali omonimi.
    const key = ownedContactId ?? id;
    const school = schoolPoints.points.get(key) ?? (ownedContactId ? 0 : schoolPoints.median);
    const academy = academyPoints.points.get(key) ?? (ownedContactId ? 0 : academyPoints.median);
    const score = nationalPoints.get(key) ?? 0;
    const estimated = !ownedContactId && (
      (!schoolPoints.points.has(key) && schoolPoints.median > 0) ||
      (!academyPoints.points.has(key) && academyPoints.median > 0)
    );
    return {
      participantId: id, school, academy, national: score, total: school + academy + score,
      ...(estimated ? { estimated } : {}),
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
