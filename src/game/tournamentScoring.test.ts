import { describe, expect, it, vi } from "vitest";
import { fightAssaults } from "./tournamentScoring";
import {
  groupScore, rankByStyle, rankPool, rankPoolLosers, seedQualifiers, seedingScore, type PoolEntry,
} from "./tournamentRanking";
import type { TournamentMatch } from "./types";

function sequence(outcomes: string) {
  const values = [...outcomes].flatMap((side) => side === "d" ? [0] : [0.8, side === "a" ? 0.2 : 0.8]);
  return () => {
    const value = values.shift();
    if (value === undefined) throw new Error("Unexpected extra assault");
    return value;
  };
}

describe("ITR assaults", () => {
  it.each([
    ["aaa", 3, 0], ["aba", 2, 1], ["aad", 2, 0], ["adb", 1, 1], ["dad", 1, 0], ["ddd", 0, 0],
  ] as const)("consumes exactly three pool assaults for %s", (sequenceText, a, b) => {
    expect(fightAssaults("school", "group", 0.5, sequence(sequenceText)))
      .toMatchObject({ arenaScoreA: a, arenaScoreB: b, doubleHits: 3 - a - b });
  });

  it("replays doubles in knockout matches and keeps a seven-point final replay", () => {
    expect(fightAssaults("academy", "bronze", 0.5, sequence("dadabaa")))
      .toMatchObject({ arenaScoreA: 3, arenaScoreB: 1, doubleHits: 2 });
    expect(fightAssaults("school", "final", 0.5, sequence("abdadbaba")))
      .toMatchObject({ arenaScoreA: 4, arenaScoreB: 3, doubleHits: 2, assaults: "abababa" });
  });

  it("breaks a tied playoff with a decisive point", () => {
    const roll = vi.fn().mockReturnValueOnce(0).mockReturnValueOnce(0).mockReturnValueOnce(0).mockReturnValue(0.7);
    expect(fightAssaults("national", "playoff", 0.5, roll))
      .toMatchObject({ arenaScoreA: 0, arenaScoreB: 1, doubleHits: 3 });
  });
});

function entry(id: string, pts: number, styleTotal: number, wins = 1, count = 5): PoolEntry {
  return { participantId: id, assaultPoints: pts, styleTotal, wins, styleCount: count, groupIndex: 0 };
}

function meeting(a: string, b: string, scoreA: number, scoreB: number): TournamentMatch {
  return {
    id: a + b, stage: "group", participantAId: a, participantBId: b,
    arenaScoreA: scoreA, arenaScoreB: scoreB, styleScoreA: 6, styleScoreB: 6,
  };
}

describe("ITR rankings and decisive playoffs", () => {
  it("reproduces the Genoa pool ordering by points and direct result", () => {
    const fourWins = entry("a", 8, 32.1, 4);
    const threeWins = entry("b", 10, 32.1, 3);
    const tied = [entry("c", 6, 32), entry("d", 6, 32)];
    const play = vi.fn();
    expect(groupScore(threeWins)).toBeCloseTo(10.642);
    expect(rankPool([fourWins, threeWins, ...tied], [meeting("c", "d", 1, 2)], play))
      .toEqual([threeWins, fourWins, tied[1], tied[0]]);
    expect(play).not.toHaveBeenCalled();
  });

  it("uses only the tied athletes' encounters, then plays off the remaining tie", () => {
    const players = ["a", "b", "c"].map((id) => entry(id, 7, 31));
    const play = vi.fn(() => "b");
    const matches = [meeting("a", "b", 1, 1), meeting("a", "c", 1, 2), meeting("b", "c", 1, 2), meeting("a", "d", 3, 0)];
    expect(rankPool(players, matches, play)).toEqual([players[2], players[1], players[0]]);
    expect(play).toHaveBeenCalledExactlyOnceWith("a", "b", "group", 0);
  });

  it("normalizes unequal pools before seeding and before ranking the eliminated athletes", () => {
    const a = entry("a", 7, 32.6);
    const b = { ...entry("b", 8, 42, 3, 6), groupIndex: 1 };
    expect(seedingScore(a)).toBeCloseTo(1.400652, 7);
    expect(seedQualifiers([b, a], vi.fn())).toEqual([a, b]);
    expect(rankPoolLosers([b, a], vi.fn())).toEqual([a, b]);
    const play = vi.fn(() => "b");
    const tie = { ...a, participantId: "b", groupIndex: 1 };
    expect(seedQualifiers([a, tie], play)).toEqual([tie, a]);
    expect(rankPoolLosers([a, tie], play)).toEqual([tie, a]);
    expect(play.mock.calls).toEqual([["a", "b", "seeding"], ["a", "b", "arena"]]);
  });

  it.each(["arena", "style"] as const)("decides %s on the field when truncated averages coincide", (reason) => {
    const totals = new Map([
      ["a", { total: 30.1, count: 5 }],
      ["b", { total: 36.125, count: 6 }],
      ["c", { total: 31, count: 5 }],
    ]);
    const play = vi.fn(() => "b");
    expect(rankByStyle(["a", "c", "b"], totals, reason, play)).toEqual(["c", "b", "a"]);
    expect(play).toHaveBeenCalledExactlyOnceWith("a", "b", reason);
  });
});
