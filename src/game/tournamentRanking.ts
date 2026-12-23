import type { TournamentMatch, TournamentPlayoff } from "./types";

export interface PoolEntry {
  participantId: string;
  groupIndex: number;
  wins: number;
  assaultPoints: number;
  styleTotal: number;
  styleCount: number;
}

export type Playoff = (a: string, b: string, reason: TournamentPlayoff, groupIndex?: number) => string;
type StyleTotals = ReadonlyMap<string, { total: number; count: number }>;

/** I voti hanno al massimo tre decimali. Somma in millesimi prima di troncare la media. */
export function styleThousandths(total: number, count: number): number {
  return count ? Math.trunc(Math.round(total * 1_000) / count) : 0;
}

export function poolStyle(entry: PoolEntry) {
  return styleThousandths(entry.styleTotal, entry.styleCount) / 1_000;
}

export function groupScore(entry: PoolEntry) {
  return entry.assaultPoints + poolStyle(entry) / 10;
}

function arenaQuotient(entry: PoolEntry) {
  return entry.assaultPoints / Math.max(1, entry.styleCount);
}

export function seedingScore(entry: PoolEntry) {
  return arenaQuotient(entry) + poolStyle(entry) / 10_000;
}

/** Separa i pari prima di giocare. Il confronto passato a sort non simula mai incontri. */
function rank<T>(
  entries: readonly T[],
  compare: (a: T, b: T) => number,
  resolve: (tied: T[]) => T[],
): T[] {
  const sorted = [...entries].sort(compare);
  const result: T[] = [];
  for (let start = 0; start < sorted.length;) {
    let end = start + 1;
    while (end < sorted.length && compare(sorted[start], sorted[end]) === 0) end++;
    if (end === start + 1) result.push(sorted[start]);
    else result.push(...resolve(sorted.slice(start, end)));
    start = end;
  }
  return result;
}

/** Anche con tre o più pari ogni confronto è un duello decisivo, senza ripescaggi casuali. */
function duelOrder<T>(entries: T[], winner: (a: T, b: T) => T): T[] {
  if (entries.length < 2) return entries;
  const middle = Math.floor(entries.length / 2);
  const left = duelOrder(entries.slice(0, middle), winner);
  const right = duelOrder(entries.slice(middle), winner);
  const ordered: T[] = [];
  let i = 0, j = 0;
  while (i < left.length && j < right.length) {
    if (winner(left[i], right[j]) === left[i]) ordered.push(left[i++]);
    else ordered.push(right[j++]);
  }
  return [...ordered, ...left.slice(i), ...right.slice(j)];
}

export function rankPool(entries: PoolEntry[], matches: readonly TournamentMatch[], play: Playoff) {
  return rank(entries, (a, b) => groupScore(b) - groupScore(a), (tied) => {
    // §27.4 e FAQ: classifica avulsa dei soli scontri diretti tra gli atleti a pari punti.
    const points = new Map(tied.map((entry) => [entry.participantId, 0]));
    for (const match of matches) {
      const { participantAId: a, participantBId: b } = match;
      if (match.stage !== "group" || !points.has(a) || !points.has(b)) continue;
      points.set(a, points.get(a)! + match.arenaScoreA);
      points.set(b, points.get(b)! + match.arenaScoreB);
    }
    return rank(tied, (a, b) => points.get(b.participantId)! - points.get(a.participantId)!,
      (stillTied) => duelOrder(stillTied, (a, b) =>
        play(a.participantId, b.participantId, "group", a.groupIndex) === a.participantId ? a : b,
      ));
  });
}

/** Gli atleti dello stesso girone arrivano già in ordine di scontro diretto o spareggio. */
export function seedQualifiers(entries: PoolEntry[], play: Playoff) {
  return rank(entries, (a, b) => seedingScore(b) - seedingScore(a), (tied) =>
    duelOrder(tied, (a, b) =>
      a.groupIndex === b.groupIndex || play(a.participantId, b.participantId, "seeding") === a.participantId ? a : b,
    ));
}

export function rankPoolLosers(entries: PoolEntry[], play: Playoff) {
  return rank(entries, (a, b) => arenaQuotient(b) - arenaQuotient(a) || poolStyle(b) - poolStyle(a),
    (tied) => duelOrder(tied, (a, b) =>
      play(a.participantId, b.participantId, "arena") === a.participantId ? a : b,
    ));
}

export function rankByStyle(ids: readonly string[], totals: StyleTotals, reason: "arena" | "style", play: Playoff) {
  const score = (id: string) => {
    const { total, count } = totals.get(id)!;
    return styleThousandths(total, count);
  };
  return rank(ids, (a, b) => score(b) - score(a),
    (tied) => duelOrder(tied, (a, b) => play(a, b, reason)));
}
