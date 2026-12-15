import { describe, expect, it } from "vitest";
import { challengeCthulhu, CTHULHU, fightCthulhu, getChallengers, resolveCthulhu, scoreTeam } from "./cthulhu";
import { judgeBeat, playCthulhuBeat, sealFactor, SEAL_SIZE } from "./cthulhuRitual";
import { isValidGameState } from "./saveValidation";
import { createChallengeGame } from "./testing/finale";
import type { CthulhuTiming } from "./types";

describe("Il sigillo dei sei", () => {
  it("counts good and perfect equally, summing the twenty changes on the original strength", () => {
    expect(CTHULHU.score).toBe(999_999);
    expect(SEAL_SIZE).toBe(20);
    expect(judgeBeat(-221)).toBe("early");
    expect(judgeBeat(221)).toBe("late");
    expect(judgeBeat(null)).toBe("miss");
    expect(judgeBeat(-220)).toBe("good");
    expect(judgeBeat(100)).toBe("perfect");
    expect(sealFactor(["good"])).toBe(1.25);
    expect(sealFactor(["perfect"])).toBe(1.25);
    expect(sealFactor(["miss"])).toBe(.95);
    for (let hits = 0; hits <= 20; hits++) {
      const sequence: CthulhuTiming[] = Array.from({ length: 20 }, (_, i) =>
        i < hits ? (i % 2 ? "perfect" : "good") : (i % 2 ? "early" : "late"));
      expect(sealFactor(sequence)).toBeCloseTo(hits * .3);
      expect(sealFactor(sequence.reverse())).toBeCloseTo(hits * .3);
    }
  });

  it("can turn a win into a loss with one error, keeping the team comparison unmodified", () => {
    const team = getChallengers(createChallengeGame(26_000, 26_000)).slice(0, 6);
    const perfect = Array(20).fill("perfect");
    const result = fightCthulhu(team, 2, perfect).result;
    expect(result).toMatchObject({ ...scoreTeam(team), won: true });
    perfect[7] = "miss";
    expect(fightCthulhu(team, 2, perfect).result.fronts).toEqual({ arena: false, style: false });
    expect(fightCthulhu(team, 2, Array(20).fill("miss")).result.won).toBe(false);
    const tie = team.map((person) => ({ ...person, arena: 27_777.75 }));
    expect(fightCthulhu(tie, 2, Array(20).fill("good")).result.fronts.arena).toBe(false);
  });

  it("charges once, resumes a saved ritual and cannot skip or replay a beat or a verdict", () => {
    const state = createChallengeGame();
    const ids = getChallengers(state).slice(0, 6).map((a) => a.id);
    const ready = challengeCthulhu(state, ids, 1_000);
    expect(ready.school.euros).toBe(state.school.euros - 666);
    expect(challengeCthulhu(ready, ids, 1_000)).toBe(ready);
    expect(playCthulhuBeat(ready, 1, 0)).toBe(ready);
    expect(playCthulhuBeat(ready, 0, NaN)).toBe(ready);
    const first = playCthulhuBeat(ready, 0, 0);
    expect(playCthulhuBeat(first, 0, null)).toBe(first);
    expect(resolveCthulhu(first, 1_000)).toBe(first);
    let restored = JSON.parse(JSON.stringify(first)) as typeof first;
    expect(isValidGameState(restored)).toBe(true);
    for (let i = 1; i < 20; i++) restored = playCthulhuBeat(restored, i, 150);
    expect(playCthulhuBeat(restored, 20, 0)).toBe(restored);
    expect(restored.randomSeed).toBe(state.randomSeed);
    expect(restored.moments.queue).toEqual([]);
    const done = resolveCthulhu(restored, 1_000);
    expect(done.finale?.ritual).toBeUndefined();
    expect(done.school.euros).toBe(ready.school.euros);
    expect(done.finale?.cthulhu?.last.timings).toEqual(restored.finale?.ritual?.timings);
    expect(done.moments.queue).toEqual(["cthulhu", "finale"]);
    expect(resolveCthulhu(done, 1_000)).toBe(done);
    expect(isValidGameState(done)).toBe(true);
    restored.finale!.ritual!.timings.push("good");
    expect(isValidGameState(restored)).toBe(false);
  });
});
