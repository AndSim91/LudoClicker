import { describe, expect, it } from "vitest";
import { fightCthulhu, getChallengers, monthsUntilChallenge, scoreTeam } from "./cthulhu";
import { GAME_CONFIG } from "./config";
import { dismissMoment } from "./moments";
import { isValidGameState } from "./saveValidation";
import { foundSchool } from "./schoolProgressionFlow";
import { completeChallenge, createChallengeGame } from "./testing/finale";

const now = 1_000 + GAME_CONFIG.gameMonthMs / 2;
const roster = (state: ReturnType<typeof createChallengeGame>) => getChallengers(state).slice(0, 6).map((p) => p.id);

describe("Cthulhu", () => {
  it.each([[100, 30_000], [30_000, 100], [100, 100]])("loses on either front (%s, %s) and breaks all swords at once", (arena, style) => {
    const state = createChallengeGame(arena, style);
    state.equipment = { totalSwords: 10, damagedSwords: 2, availableSwords: 3, wear: 3 };
    state.school.euros = 666;
    const lost = completeChallenge(state, roster(state), now);
    expect(lost.school.euros).toBe(0);
    expect(lost.equipment).toEqual({ totalSwords: 10, damagedSwords: 10, availableSwords: 0, wear: 3 });
    expect(lost.moments.queue).toEqual(["cthulhu"]);
    expect(lost.finale?.cthulhu).toMatchObject({ attempts: 1, wins: 0, last: { broken: 8, won: false } });
    expect(lost.secretUpgradeDiscoveries).not.toContain("divine-touch");
    expect(isValidGameState(lost)).toBe(true);
  });

  it("adds the six contributions without rounding each athlete and rejects ties", () => {
    const team = getChallengers(createChallengeGame()).slice(0, 6)
      .map((person) => ({ ...person, arena: 166666.5, style: 166666.5 }));
    expect(scoreTeam(team)).toEqual({ arena: 999999, style: 999999 });
    expect(fightCthulhu(team, 2).result.won).toBe(false);
    team[0].arena += .01;
    expect(fightCthulhu(team, 2).result.won).toBe(false);
    team[5].style += .01;
    expect(scoreTeam(team)).toEqual({ arena: 999999.01, style: 999999.01 });
  });

  it("plays the duel even above both thresholds, consuming only the seeded game rolls", () => {
    const state = createChallengeGame();
    const ids = roster(state);
    const win = completeChallenge(state, ids, now);
    const loss = completeChallenge({ ...state, randomSeed: 1 }, ids, now);
    expect(win.randomSeed).not.toBe(state.randomSeed);
    expect(completeChallenge(state, ids, now)).toEqual(win);
    expect(win.finale?.cthulhu?.last.fronts).toEqual({ arena: true, style: true });
    expect(loss.finale?.cthulhu?.last).toMatchObject({ arena: 176002.2, style: 176002.2, won: false });
    expect(loss.equipment.damagedSwords).toBe(state.equipment.totalSwords);
    expect(loss.moments.queue).toEqual(["cthulhu"]);
  });

  it("requires six distinct eligible athletes, the unlock and available funds", () => {
    const state = createChallengeGame();
    const ids = roster(state);
    for (const invalid of [ids.slice(1), [...ids, "7"], [...ids.slice(1), ids[1]], ["?", ...ids.slice(1)]]) {
      expect(completeChallenge(state, invalid, now)).toBe(state);
    }
    const athlete = state.contacts.find((a) => a.id === ids[0])!;
    athlete.forms = [];
    expect(completeChallenge(state, ids, now)).toBe(state);
    athlete.forms = ["form-1"];
    state.school.euros = 665.99;
    expect(completeChallenge(state, ids, now)).toBe(state);
    state.school.euros = 666;
    state.network.schoolCount = 6;
    expect(completeChallenge(state, ids, now)).toBe(state);
  });

  it("keeps the original ending and unlocks ToccoDiGilo only on the first win, with unlimited rematches", () => {
    const state = createChallengeGame();
    state.randomSeed = 3; // Due vittorie consecutive per verificare che il finale si veda una volta sola.
    const ids = roster(state);
    const won = completeChallenge(state, ids, now);
    expect(won.finale?.cthulhu?.last).toMatchObject({ arena: 176002.2, style: 176002.2, won: true, broken: 0 });
    expect(won.equipment).toBe(state.equipment);
    expect(won.secretUpgradeDiscoveries).toContain("divine-touch");
    expect(won.moments.queue).toEqual(["cthulhu", "finale"]);
    const done = dismissMoment(dismissMoment(won));
    expect(monthsUntilChallenge(done, now)).toBe(6);
    const sixMonths = 6 * GAME_CONFIG.gameMonthMs;
    done.school.currentMonth += 6;
    done.school.nextFeeAt += sixMonths;
    expect(completeChallenge(done, ids, now + sixMonths - 1)).toBe(done);
    const again = completeChallenge(done, ids, now + sixMonths);
    expect(again.moments.queue).toEqual(["cthulhu"]);
    expect(again.finale).toMatchObject({ completato: true, cthulhu: { attempts: 2, wins: 2 } });
    expect(again.school.euros).toBe(668);
    expect(isValidGameState(again)).toBe(true);
  });

  it("carries the exact remaining wait through a foundation after a defeat", () => {
    const state = createChallengeGame(1200);
    const lost = dismissMoment(completeChallenge(state, roster(state), now));
    lost.tournaments.academyTitlesCurrentSchool = 1;
    const later = now + GAME_CONFIG.gameMonthMs / 4;
    const founded = foundSchool(lost, { name: "Ordine", city: "Genova" }, later);
    expect(founded.network.schoolCount).toBe(lost.network.schoolCount + 1);
    expect(monthsUntilChallenge(founded, later)).toBeCloseTo(5.75);
    expect(founded.finale?.cthulhu?.attempts).toBe(1);
  });

  it("saves the six identities and names in selection order and still accepts results with names only", () => {
    const state = createChallengeGame(1200);
    const ids = roster(state);
    const played = completeChallenge(state, [...ids].reverse(), now);
    const last = played.finale!.cthulhu!.last;
    expect(last.teamIds).toEqual([...ids].reverse());
    const names = new Map(getChallengers(state).map(a => [a.id, a.name]));
    expect(last.team).toEqual([...ids].reverse().map(id => names.get(id)));
    expect(isValidGameState(played)).toBe(true);
    last.teamIds = Array(6).fill(ids[0]);
    expect(isValidGameState(played)).toBe(false);
    delete last.teamIds;
    delete last.timings;
    expect(isValidGameState(played)).toBe(true);
  });
});
