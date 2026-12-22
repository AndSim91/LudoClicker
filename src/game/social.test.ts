import { describe, expect, it } from "vitest";
import { GAME_CONFIG } from "./config";
import { createInitialState, gameReducer } from "./engine";
import { getEventAttendanceBonus } from "./eventRewards";
import { getPrestigeReputationPreview } from "./reputation";
import { resolveSocialContentCycles } from "./collaboratorAutomationOutcomes";
import { exportGame, importGame } from "./save";
import { nextRandom } from "./random";
import {
  getFollowerTransferRange,
  getMonthlySocialIncome,
  getSocialContentCharacters,
  getSocialDoubleFollowerChance,
  getSocialEventPromotionBonus,
  getSocialFollowerChance,
  getSocialFollowerValue,
  transferFollowers,
} from "./social";

describe("Social", () => {
  it("uses the approved base values", () => {
    const levels = createInitialState(1_000).upgrades;

    expect(GAME_CONFIG.socialUnlockCollaborators).toBe(15);
    expect(getSocialContentCharacters(levels)).toBe(50_000);
    expect(getSocialFollowerChance(levels)).toBe(0.5);
    expect(getSocialDoubleFollowerChance(levels)).toBe(0);
    expect(getSocialEventPromotionBonus(0)).toBe(0);
    expect(getSocialFollowerValue(levels)).toBe(0.1);
  });

  it("adds 2.5% Event promotion every 1,000 followers without a cap", () => {
    expect(getSocialEventPromotionBonus(100)).toBeCloseTo(0.0025, 6);
    expect(getSocialEventPromotionBonus(999)).toBeCloseTo(0.024975, 6);
    expect(getSocialEventPromotionBonus(1_000)).toBe(0.025);
    expect(getSocialEventPromotionBonus(1_500)).toBeCloseTo(0.0375, 6);
    expect(getSocialEventPromotionBonus(10_000)).toBe(0.25);
  });

  it("uses the approved upgrade ladders", () => {
    const levels = createInitialState(1_000).upgrades;
    const maximum = {
      ...levels,
      "social-content-synthesis": 5,
      "winning-advertising": 5,
      "marketing-course": 5,
    };

    expect(getSocialContentCharacters(maximum)).toBe(25_000);
    expect(getSocialFollowerChance(maximum)).toBe(0.95);
    expect(getSocialDoubleFollowerChance(maximum)).toBe(0.05);
    expect([0, 1, 2, 3, 4, 5].map(level =>
      getSocialFollowerValue({ ...levels, "marketing-course": level }),
    )).toEqual([0.1, 0.15, 0.2, 0.3, 0.4, 0.5]);
  });

  it("collects sponsorships monthly and applies only A.N.D.E.R.", () => {
    const initial = createInitialState(1_000);
    const state = {
      ...initial,
      school: { ...initial.school, followers: 1_000 },
      unlocks: { ...initial.unlocks, social: true },
      upgrades: {
        ...initial.upgrades,
        "registration-form": 5,
        "order-secretariat": 2,
      },
    };

    expect(getMonthlySocialIncome(state)).toBe(120);
  });

  it("credits sponsorships with the monthly fees instead of content cycles", () => {
    const initial = createInitialState(1_000);
    const state = {
      ...initial,
      school: { ...initial.school, followers: 1_000 },
      unlocks: { ...initial.unlocks, social: true },
    };

    const collected = gameReducer(state, {
      type: "TICK",
      now: state.school.nextFeeAt,
    });

    expect(collected.school.euros).toBe(100);
    expect(collected.statistics.eurosEarned).toBe(100);
    expect(collected.statistics.socialContentCycles).toBe(0);
  });
});

describe("Follower alla fondazione", () => {
  const details = { name: "Faro", city: "Trieste" };

  it("senza nuovi follower conserva il Network e non consuma il seme casuale", () => {
    expect(transferFollowers({ followers: 0 }, 7)).toEqual({ retained: 0, nextSeed: 7 });
    const school = { followers: 115_895, followersAtFoundation: 115_895 };
    expect(transferFollowers(school, 7)).toEqual({ retained: 115_895, nextSeed: 7 });
    expect(getFollowerTransferRange(school)).toEqual({ min: 115_895, max: 115_895 });
  });

  it("estrae una sola volta entro l'intervallo mostrato, anche sui vecchi salvataggi", () => {
    const school = { followers: 100 };
    expect(getFollowerTransferRange(school)).toEqual({ min: 19, max: 38 });
    expect(transferFollowers(school, 7)).toEqual({ retained: 38, nextSeed: nextRandom(7)[1] });
    expect(transferFollowers(school, 36).retained).toBe(19);
    expect(transferFollowers({ followers: 1 }, 36).retained).toBe(0);
  });

  it("riduce la quota dei nuovi sia con la base del Network sia con il pubblico locale", () => {
    const range = (network: number, local: number) =>
      getFollowerTransferRange({ followersAtFoundation: network, followers: network + local });
    expect(range(0, 2_500)).toEqual({ min: 250, max: 500 });
    expect(range(1_500, 2_500)).toEqual({ min: 1_625, max: 1_750 });
    expect(range(0, 100_000)).toEqual({ min: 488, max: 976 });
    expect(range(1_500, 100_000)).toEqual({ min: 1_744, max: 1_988 });
    expect(range(0, 1_000_000_000)).toEqual({ min: 500, max: 1_000 });
  });

  it("aggiunge al Network solo i nuovi che seguono la scuola e li protegge nei passaggi successivi", () => {
    const base = createInitialState(1_000);
    const ready = {
      ...base,
      randomSeed: 7,
      school: { ...base.school, followersAtFoundation: 1_500, followers: 4_000 },
      statistics: { ...base.statistics, socialFollowersGained: 4_000 },
      tournaments: { ...base.tournaments, academyTitlesCurrentSchool: 1 },
    };
    const action = { type: "FOUND_SCHOOL" as const, details, now: 2_000 };
    const next = gameReducer(ready, action);
    expect(next.school).toMatchObject({ followers: 1_750, followersAtFoundation: 1_750, fame: 0 });
    expect(next.messages.find(m => m.subject === "Trieste ha una scuola")?.preview)
      .toContain("Il Network guadagna 250 follower. Alla vecchia sede restano 2.250 follower.");

    const again = gameReducer({ ...next, tournaments: ready.tournaments }, { ...action, now: 3_000 });
    expect(again.school).toMatchObject({ followers: 1_750, followersAtFoundation: 1_750, fame: 0 });
    expect(again.randomSeed).toBe(next.randomSeed);
    expect(again.statistics.socialFollowersGained).toBe(4_000);
  });

  it("trasferisce il pubblico attuale una sola volta e dà Fama solo per i nuovi arrivi", () => {
    const base = createInitialState(1_000);
    const ready = {
      ...base,
      randomSeed: 0,
      unlocks: { ...base.unlocks, social: true },
      school: { ...base.school, fame: 1_500, followers: 1_000 },
      statistics: { ...base.statistics, socialFollowersGained: 4_000 },
      tournaments: { ...base.tournaments, academyTitlesCurrentSchool: 1 },
    };
    const action = { type: "FOUND_SCHOOL" as const, details, now: 2_000 };
    const founded = gameReducer(ready, action);
    expect(founded.network.schools[0].fame).toBe(1_500);
    expect(founded.school).toMatchObject({ followers: 250, fame: 0 });
    expect(founded.statistics.socialFollowersGained).toBe(4_000);
    expect(getPrestigeReputationPreview(founded).famePoints).toBe(0);
    expect(getMonthlySocialIncome(founded)).toBe(25);
    expect(getEventAttendanceBonus(founded)).toBeCloseTo(0.00625, 6);
    expect(founded.messages.find(m => m.subject === "Trieste ha una scuola")?.preview)
      .toContain("Alla vecchia sede restano 750 follower. Riparti con 250 follower");

    const restored = importGame(exportGame(founded))!;
    expect(restored.school).toMatchObject({ followers: 250, followersAtFoundation: 250, fame: 0 });
    expect(restored.randomSeed).toBe(founded.randomSeed);
    const refused = gameReducer(restored, action);
    expect(refused.school.followers).toBe(250);
    expect(refused.randomSeed).toBe(restored.randomSeed);
    const post = resolveSocialContentCycles(restored, 1);
    expect(post.followersGained).toBe(1);
    expect(post.state.school).toMatchObject({ followers: 251, fame: 1 });
    expect(post.state.statistics.socialFollowersGained).toBe(4_001);

    const third = gameReducer({
      ...post.state,
      tournaments: { ...post.state.tournaments, academyTitlesCurrentSchool: 1 },
    }, { ...action, now: 3_000 });
    expect(third.school).toMatchObject({ followers: 250, followersAtFoundation: 250, fame: 0 });
    expect(third.statistics.socialFollowersGained).toBe(4_001);
  });
});
