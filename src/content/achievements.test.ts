import { GAME_CONFIG } from "../game/config";
import { describe, expect, it } from "vitest";
import { addAdminMembers } from "../game/adminFlow";
import { getCareer } from "../game/career";
import { createInitialState, gameReducer } from "../game/engine";
import { migrate } from "../game/saveMigrations";
import { foundSchool } from "../game/schoolProgressionFlow";
import type { GameState } from "../game/types";
import {
  ACHIEVEMENT_TOTAL,
  ALL_ACHIEVEMENT_KEYS,
  SECRET_ACHIEVEMENTS,
  TIERED_ACHIEVEMENTS,
  getNewAchievementKeys,
} from "./achievements";

const details = { name: "Ordine del Faro", city: "Trieste", motto: "", specialization: "redazione" as const };

describe("achievements", () => {
  it("checks returning secret legends again when the contact list changes", () => {
    const initial = createInitialState(1_000);
    const returning = { ...initial.contacts[0], secretLegendaryId: "marco-palena" as const };
    const condition = SECRET_ACHIEVEMENTS.find((item) => item.id === "back-to-the-gym")!.condition;
    const opponent: GameState = { ...initial, contacts: [{ ...returning, source: "tournament" }] };
    expect(condition(opponent)).toBe(false);
    expect(condition({ ...opponent, contacts: [{ ...returning, source: "event" }] })).toBe(true);
    expect(condition(opponent)).toBe(false);
  });

  it("has 30 tiered achievements and 10 secrets with unique ids", () => {
    expect(TIERED_ACHIEVEMENTS).toHaveLength(30);
    expect(SECRET_ACHIEVEMENTS).toHaveLength(10);
    expect(ACHIEVEMENT_TOTAL).toBe(100);
    expect(new Set(ALL_ACHIEVEMENT_KEYS).size).toBe(100);
    for (const definition of TIERED_ACHIEVEMENTS) {
      const [bronze, silver, gold] = definition.thresholds;
      expect(bronze < silver && silver < gold).toBe(true);
    }
  });

  it("unlocks every tier reached at once, then nothing again", () => {
    const initial = createInitialState(1_000);
    const state: GameState = { ...initial, statistics: { ...initial.statistics, emailsSent: 1_500 } };
    const keys = getNewAchievementKeys(state);
    expect(keys).toEqual(expect.arrayContaining(["emails:bronze", "emails:silver"]));
    expect(keys).not.toContain("emails:gold");

    const earned = gameReducer(state, { type: "TICK", now: 2_000 });
    expect(earned.achievements).toEqual(expect.arrayContaining(["emails:bronze", "emails:silver"]));
    expect(getNewAchievementKeys(earned)).toEqual([]);
  });

  it("keeps secrets locked until their condition holds", () => {
    const initial = createInitialState(1_000);
    expect(getNewAchievementKeys(initial)).not.toContain("abandoned-armory");
    const broken = { ...initial, equipment: { ...initial.equipment, totalSwords: 2_000, damagedSwords: 1_000 } };
    expect(getNewAchievementKeys(broken)).toContain("abandoned-armory");
  });

  it.each(["MAINTAIN_EQUIPMENT", "TICK"] as const)("credits all 13 repaired swords exactly once via %s", (type) => {
    const base = createInitialState(1_000);
    const state: GameState = {
      ...base,
      achievements: ["maintenance:bronze"],
      statistics: { ...base.statistics, maintenanceCompleted: 87 },
      school: { ...base.school, euros: 10_000 },
      equipment: { ...base.equipment, totalSwords: 20, damagedSwords: 13, availableSwords: 7 },
      automation: { ...base.automation, equipmentBuffer: 13 * GAME_CONFIG.equipmentSwordRepairWork },
    };
    const repaired = gameReducer(state, { type, now: 2_000 });
    expect(repaired.equipment.damagedSwords).toBe(0);
    expect(repaired.statistics.maintenanceCompleted).toBe(100);
    expect(repaired.achievements).toContain("maintenance:silver");
    expect(repaired.achievements).not.toContain("maintenance:gold");
    expect(gameReducer(repaired, { type, now: 3_000 }).statistics.maintenanceCompleted).toBe(100);
  });

  it("counts only the repairs the school can afford", () => {
    const base = createInitialState(1_000);
    const repaired = gameReducer({
      ...base,
      statistics: { ...base.statistics, maintenanceCompleted: 998 },
      school: { ...base.school, euros: 2 * GAME_CONFIG.equipmentDamagedSwordRepairCost },
      equipment: { ...base.equipment, damagedSwords: 3, availableSwords: 3 },
    }, { type: "MAINTAIN_EQUIPMENT", now: 2_000 });
    expect(repaired.equipment.damagedSwords).toBe(1);
    expect(repaired.statistics.maintenanceCompleted).toBe(1_000);
    expect(repaired.achievements).toContain("maintenance:gold");
  });

  it.each([[73, 469], [1_500, 1_500]])("reconciles %i career followers with the current school only once", (previous, expected) => {
    const base = createInitialState(1_000);
    const saved = {
      ...base,
      school: { ...base.school, followers: 469, fame: 469 },
      statistics: { ...base.statistics, socialFollowersGained: previous, maintenanceCompleted: 15 },
      achievements: ["maintenance:bronze"],
    };
    const restored = migrate(saved) as GameState;
    expect(restored.statistics.socialFollowersGained).toBe(expected);
    expect(restored.statistics.maintenanceCompleted).toBe(15);
    expect(restored.achievements).toEqual(saved.achievements);
    expect((migrate(restored) as GameState).statistics.socialFollowersGained).toBe(expected);
  });

  it("carries the career counters across the prestige", () => {
    const base = addAdminMembers(createInitialState(1_000), 125);
    const ready: GameState = {
      ...base,
      school: { ...base.school, fame: 40_000, followers: 1_200 },
      statistics: { ...base.statistics, socialFollowersGained: 1_200, maintenanceCompleted: 15 },
      achievements: ["followers:bronze", "maintenance:bronze"],
      player: { ...base.player, perfectPhrases: 7 },
      tournaments: { ...base.tournaments, nationalTitlesCurrentSchool: 1 },
    };
    const founded = foundSchool(ready, details, 2_000, { upgrades: {}, rent: 6 });
    expect(getCareer(founded)).toMatchObject({
      reputationEarned: 10,
      perfectPhrases: 7,
      maxRentPoints: 6,
      earliestFoundationYear: 0,
    });
    expect(founded.player.perfectPhrases).toBeUndefined();
    expect(founded.school.followers).toBeGreaterThanOrEqual(396);
    expect(founded.school.followers).toBeLessThanOrEqual(486);
    expect(founded.statistics).toMatchObject({ socialFollowersGained: 1_200, maintenanceCompleted: 15 });
    expect(founded.achievements).toEqual(expect.arrayContaining(ready.achievements));
  });

  it("drops the old achievements except the two secrets and rebuilds the counters (v87)", () => {
    const initial = createInitialState(1_000);
    const saved = {
      ...initial,
      version: 86,
      achievements: ["first-email", "persistent-invites", "ten-schools"],
      statistics: { ...initial.statistics, career: undefined },
      tournaments: { ...initial.tournaments, nationalTitlesCurrentSchool: 2, championsVictoryCurrentSchool: true },
    };
    const migrated = migrate(saved) as GameState;
    expect(migrated.version).toBe(GAME_CONFIG.version);
    expect(migrated.achievements).toEqual(["persistent-invites"]);
    expect(getCareer(migrated)).toMatchObject({ nationalTitles: 2, championsWins: 1 });
  });
});
