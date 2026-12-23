import { describe, expect, it } from "vitest";
import { bracketSeedOrder, rankRoundLosers } from "./tournamentBracket";

describe("Arena bracket", () => {
  it("uses the Ander Games order for a field of sixteen", () => {
    expect(bracketSeedOrder(16)).toEqual([1, 16, 8, 9, 4, 13, 5, 12, 2, 15, 7, 10, 3, 14, 6, 11]);
  });

  it.each([4, 8, 12, 16, 20, 24, 28, 32])("reserves byes for the best seeds out of %i", (count) => {
    const bracket = bracketSeedOrder(count);
    const size = 2 ** Math.ceil(Math.log2(count));
    expect(bracket).toHaveLength(size);
    expect(new Set(bracket).size).toBe(size);
    const byes: number[] = [];
    for (let i = 0; i < size; i += 2) {
      expect(bracket[i] + bracket[i + 1]).toBe(size + 1);
      if (bracket[i + 1] > count) byes.push(bracket[i]);
    }
    expect(byes.sort((a, b) => a - b)).toEqual(Array.from({ length: size - count }, (_, i) => i + 1));
  });

  it("breaks ties by seed after truncating, even when rounding would split the tie", () => {
    const totals = new Map([
      ["a", { total: 30.1, count: 5 }],   // 6.020
      ["b", { total: 36.125, count: 6 }], // 6.020833...
      ["c", { total: 31, count: 5 }],     // 6.200
    ]);
    const seeds = new Map([["a", 1], ["b", 2], ["c", 3]]);
    expect(rankRoundLosers(["b", "c", "a"], totals, seeds)).toEqual(["c", "a", "b"]);
  });
});
