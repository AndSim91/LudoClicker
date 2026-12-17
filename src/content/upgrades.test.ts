import { describe, expect, it } from "vitest";
import type { GameState, UpgradeId } from "../game/types";
import {
  UPGRADE_CATEGORIES,
  UPGRADE_DEFINITIONS,
  areAllFormBranchesUnlocked,
  createInitialUpgradeLevels,
  getMaxGameSpeed,
  getRequiredNetworkSchools,
  getUpgradeDefinition,
  getAgonistCourseMaximumStatGain,
  getAnnualFormTrainingLimit,
  getCreativityProgress,
  getEquipmentPreparedWorkMaximum,
  getEquipmentSwordRepairWork,
  getMissingUpgradeRequirement,
  getUpgradeCategoryPoints,
  getInstructorBranchCapacityBonus,
  getPagoSportAllCourseSpeedBonus,
  getPagoSportTechnicianSpeedBonus,
  getQualifyingCourseCostMultiplier,
  getSISTechnicianCourseSpeedBonus,
  getTrialDurationMs,
  getTrainingExamSuccessChanceBonus,
  getUpgradeCost,
  getUpgradeEffectTotal,
  UPGRADE_COMPLETION_TARGET,
  isAgonistCourseUnlocked,
  isAthleticPreparationUnlocked,
} from "./upgrades";

function levelsWith(values: Partial<Record<UpgradeId, number>>) {
  return { ...createInitialUpgradeLevels(), ...values };
}

function definitionsFor(category: (typeof UPGRADE_CATEGORIES)[number]["id"]) {
  return UPGRADE_DEFINITIONS.filter(
    (definition) =>
      definition.category === category &&
      !definition.hidden,
  );
}

function costsFor(category: (typeof UPGRADE_CATEGORIES)[number]["id"]) {
  return Object.fromEntries(definitionsFor(category).map((definition) => [
    definition.id,
    Array.from(
      { length: definition.maxLevel },
      (_, level) => catalogueCost(definition, level),
    ),
  ]));
}

/** The price written in the catalogue; the shop applies the quarter and the branch curve. */
function catalogueCost(definition: (typeof UPGRADE_DEFINITIONS)[number], level: number) {
  return definition.levelCosts?.[level] ?? definition.baseCost * definition.costGrowth ** level;
}

describe("upgrade catalog", () => {
  it("keeps every branch within ten upgrades (AGENTS.md, 06/10)", () => {
    for (const category of UPGRADE_CATEGORIES) {
      expect(definitionsFor(category.id).length, category.id).toBeLessThanOrEqual(10);
    }
  });

  it("contains eight public branches plus the secret row", () => {
    expect(UPGRADE_CATEGORIES.map((category) => category.id)).toEqual([
      "speed",
      "writing",
      "charisma",
      "welcome",
      "equipment",
      "gadget",
      "instructors",
      "organization",
      "network",
      "secrets",
    ]);
    for (const category of UPGRADE_CATEGORIES) {
      if (category.id === "secrets") continue;
      // One column per visible node.
      const expected = {
        speed: 9, writing: 9, charisma: 9, welcome: 9, equipment: 10, gadget: 10, instructors: 9, organization: 9, network: 10,
      } as Record<string, number>;
      expect(definitionsFor(category.id), category.id).toHaveLength(expected[category.id] ?? 7);
    }
    expect(definitionsFor("secrets").map((definition) => definition.id)).toEqual([
      "project-x",
      "divine-touch",
    ]);
  });

  it("uses the approved costs for Scrittura, Creatività, Carisma and Accoglienza", () => {
    expect(costsFor("speed")).toEqual({
      "comfortable-keyboard": [50, 100, 200, 400, 800],
      "writing-rhythm": [100, 250, 600, 1_500],
      "quick-phrases": [150, 300, 600, 1_200, 2_400],
      "stock-phrases": [400, 800, 1_600, 3_200, 6_400],
      "automatic-signature": [300, 600, 1_200, 2_400, 4_800],
      "smart-fields": [600, 1_200, 2_400, 4_800, 9_600],
      "social-content-synthesis": [2_500, 5_000, 10_000, 20_000, 40_000],
      "instant-review": [2_500, 5_000, 10_000, 20_000, 40_000],
      "mail-merge": [25_000, 37_500, 56_000, 84_000, 127_000],
    });
    expect(costsFor("writing")).toEqual({
      "spell-check": [50, 100, 200, 400, 800],
      "professional-email": [100, 200, 400, 800, 1_600],
      "personalized-invite": [150, 300, 600, 1_200, 2_400],
      "call-to-action": [300, 600, 1_200, 2_400, 4_800],
      "email-layout": [600, 1_200, 2_400, 4_800, 9_600],
      "winning-advertising": [5_000, 10_000, 20_000, 40_000, 80_000],
      "marketing-course": [10_000, 15_000, 22_500, 34_000, 51_000],
      "influencer-project": [25_000, 50_000, 100_000, 200_000, 400_000],
      "sponsor-contracts": [10_000, 30_000, 80_000, 200_000],
    });
    expect(costsFor("charisma")).toEqual({
      "prepared-presentation": [50, 100, 200, 400, 800],
      "qr-cards": [100, 200, 400, 800, 1_600],
      "coordinated-demo": [150, 300, 600, 1_200, 2_400],
      "recognizable-stand": [300, 600, 1_200, 2_400, 4_800],
      "event-multiverse": [4_000, 20_000],
      "demo-set": [600, 1_200, 2_400, 4_800, 9_600],
      "difficult-questions": [5_000, 10_000, 20_000, 40_000, 80_000],
      "not-that-thing": [10_000, 25_000, 50_000, 100_000, 200_000],
      "busy-calendar": [25_000, 50_000, 100_000, 200_000, 400_000],
    });
    expect(costsFor("welcome")).toEqual({
      "welcome-procedure": [50, 100, 200, 400, 800],
      "clear-material": [150, 300, 600, 1_200, 2_400],
      "tested-intro": [300, 600, 1_200, 2_400, 4_800],
      "prepared-room": [600, 1_200, 2_400, 4_800, 9_600],
      "group-chat": [500, 1_000, 2_000, 4_000, 8_000],
      "dedicated-helper": [2_500, 5_000, 10_000, 20_000, 40_000],
      "order-welcome": [5_000, 10_000, 20_000, 40_000, 80_000],
      "memorable-experience": [10_000, 25_000, 50_000, 100_000, 200_000],
      "bring-a-friend": [25_000, 50_000, 100_000, 200_000, 400_000],
    });
  });

  it("uses the approved costs for Attrezzatura and Organizzazione", () => {
    expect(costsFor("equipment")).toEqual({
      "official-supplier": [500],
      jukebox: [2_500],
      "pre-event-check": [100, 200, 400, 800, 1_600],
      "maintenance-kit": [250, 500, 1_000, 2_000, 4_000],
      "wave-rollup": [750, 1_500, 3_000, 6_000, 12_000],
      "organized-rack": [500, 750, 1_000, 1_500, 2_500],
      "essential-parts": [1_000, 2_000, 4_000, 8_000, 16_000],
      checklist: [2_500, 5_000, 10_000, 20_000, 40_000],
      "equipment-register": [5_000, 10_000, 20_000, 40_000, 80_000],
      "all-fixed": [10_000, 25_000, 50_000, 100_000, 200_000],
    });
    expect(costsFor("organization")).toEqual({
      "shared-calendar": [500, 1_000, 2_000, 4_000, 8_000],
      "collaborator-shifts": [2_500, 5_000, 10_000, 20_000, 40_000],
      "standard-procedures": [5_000, 10_000, 20_000, 40_000, 80_000],
      "registration-form": [5_000, 10_000, 20_000, 40_000, 80_000],
      "operational-priorities": [25_000],
      "training-office": [15_000],
      "order-secretariat": [10_000, 25_000, 50_000, 100_000, 200_000],
      "deposit-account": [10_000, 20_000, 40_000, 80_000, 160_000],
      "cash-advance": [3_000, 6_000, 12_000, 24_000, 48_000],
    });
  });

  it("keeps the catalogue prices of Gadget and Teaching, at a quarter in the shop", () => {
    expect(costsFor("gadget")).toEqual({
      "gadget-showcase": [2_500, 5_000, 10_000, 25_000, 50_000],
      "gadget-online-store": [5_000, 7_500, 11_000, 17_000, 25_000, 38_000, 57_000, 85_000, 128_000],
      "gadget-design-tools": [5_000, 10_000, 20_000, 40_000, 80_000],
      "gadget-revision-lab": [5_000, 10_000, 20_000, 40_000, 80_000],
      "gadget-order-management": [10_000, 20_000, 40_000, 80_000, 160_000],
      "gadget-sales-training": [15_000, 30_000, 60_000, 120_000, 240_000],
      "gadget-cross-selling": [25_000, 50_000, 100_000, 200_000, 400_000],
      "rhythm-gamer": [7_500, 15_000, 30_000, 60_000, 120_000],
      multitasking: [150_000, 750_000],
      "gadget-event-stall": [20_000, 40_000, 80_000, 160_000, 320_000],
    });
    expect(costsFor("instructors")).toEqual({
      "talent-eye": [1_000, 10_000],
      "technical-arena": [1_000, 2_000, 5_000, 7_500, 10_000],
      "instructor-versatility": [2_000, 4_000, 8_000, 16_000, 32_000],
      "e-learning": [1_500, 6_000, 20_000],
      "sis-accreditation": [5_000, 10_000, 20_000, 40_000],
      "cost-of-service": [2_500, 5_000, 10_000, 25_000, 50_000],
      "promiscuous-instructor": [10_000, 25_000, 50_000, 100_000, 200_000, 400_000],
      "agonist-course-intensity": [
        25_000, 37_500, 56_000, 84_000, 127_000, 190_000, 285_000, 427_000, 641_000, 961_000,
      ],
      pagosport: [100_000, 150_000, 225_000],
    });
    const gadget = definitionsFor("gadget")[0];
    const teaching = definitionsFor("instructors")[0];
    const writing = definitionsFor("speed")[0];
    // From 15/10 each branch has its own scale on the catalogue, same +20% curve.
    expect(getUpgradeCost(gadget, 0)).toBe(44);
    expect(getUpgradeCost(gadget, 0, { ...createInitialUpgradeLevels(), "gadget-design-tools": 2 })).toBe(63);
    expect(getUpgradeCost(teaching, 0)).toBe(50);
    expect(getUpgradeCost(writing, 0)).toBe(15);
  });

  it("raises prices by 20% for every level already bought in the same branch", () => {
    const keyboard = getUpgradeDefinition("comfortable-keyboard")!;
    const levels = { ...createInitialUpgradeLevels(), "writing-rhythm": 2, "spell-check": 3 };
    // Two points in Scrittura: 50 € × 0,308 × 1,2² ≈ 22 €. Creatività does not count.
    expect(getUpgradeCost(keyboard, 0, levels)).toBe(22);
    // A new school starts from no levels: back to the starting price.
    expect(getUpgradeCost(keyboard, 0, createInitialUpgradeLevels())).toBe(15);
  });

  it("costs about the same to complete every branch: 250 M for 44 points, in proportion", () => {
    for (const category of UPGRADE_CATEGORIES) {
      if (category.id === "network" || category.id === "secrets") continue;
      const definitions = definitionsFor(category.id).filter((entry) => entry.id !== "jukebox");
      let levels = createInitialUpgradeLevels();
      let points = 0;
      let total = 0;
      // The cheapest way: always the cheapest level the branch points allow.
      for (;;) {
        const open = definitions.filter((definition) =>
          levels[definition.id] < definition.maxLevel && (definition.requiredBranchPoints ?? 0) <= points);
        if (open.length === 0) break;
        const [cost, next] = open
          .map((definition) => [getUpgradeCost(definition, levels[definition.id], levels), definition] as const)
          .sort((left, right) => left[0] - right[0])[0];
        total += cost;
        points += 1;
        levels = { ...levels, [next.id]: levels[next.id] + 1 };
      }
      const target = UPGRADE_COMPLETION_TARGET.euros * points / UPGRADE_COMPLETION_TARGET.points;
      expect(Math.abs(total / target - 1), category.id).toBeLessThan(0.01);
    }
  });

  it("keeps the Network delle Onde at its own prices", () => {
    const council = getUpgradeDefinition("grand-council")!;
    const levels = { ...createInitialUpgradeLevels(), "multi-site-coordination": 5 };
    expect(getUpgradeCost(council, 0, levels)).toBe(10_000_000);
  });
});

describe("branch effects", () => {
  it("applies the approved Scrittura totals", () => {
    const maximum = levelsWith({
      "comfortable-keyboard": 5,
      "quick-phrases": 5,
      "automatic-signature": 5,
      "smart-fields": 5,
      "social-content-synthesis": 5,
      "instant-review": 5,
      "mail-merge": 5,
    });
    expect(getUpgradeEffectTotal(maximum, "writingPower")).toBe(3);
    expect(getUpgradeEffectTotal(maximum, "editorialAutomationMultiplier")).toBe(1.25);
    expect(getUpgradeEffectTotal(maximum, "emailInitialProgress")).toBe(0.25);
    expect(getUpgradeEffectTotal(maximum, "socialCopyShare")).toBe(0.25);
  });

  it("reaches 35 Creativity points and the approved Event totals", () => {
    const maximum = Object.fromEntries(
      UPGRADE_DEFINITIONS.map((definition) => [definition.id, definition.maxLevel]),
    ) as ReturnType<typeof createInitialUpgradeLevels>;
    expect(getCreativityProgress(maximum)).toBe(1);
    expect(getUpgradeEffectTotal(maximum, "eventContactsMultiplier")).toBeCloseTo(1.35);
    expect(getUpgradeEffectTotal(maximum, "eventAttendanceMultiplier")).toBeCloseTo(0.9);
    expect(getUpgradeEffectTotal(maximum, "enrollmentProgress")).toBeCloseTo(1);
    expect(getUpgradeEffectTotal(maximum, "failedTrialRetryChance")).toBe(0.25);
    expect(getTrialDurationMs(maximum, 30_000)).toBe(25_000);
  });

  it("scales Banco da lavoro from 2% to 10% of all sword capacity", () => {
    const equipment = {
      totalSwords: 6,
      availableSwords: 6,
      damagedSwords: 0,
      wear: 0,
    };
    const maximums = [1, 2, 3, 4, 5].map((level) =>
      getEquipmentPreparedWorkMaximum({
        equipment,
        upgrades: levelsWith({ "organized-rack": level }),
      } as Pick<GameState, "equipment" | "upgrades">)
    );
    expect(maximums).toEqual([12, 24, 36, 48, 60]);
    expect(getEquipmentPreparedWorkMaximum({
      equipment: { ...equipment, totalSwords: 10 },
      upgrades: levelsWith({ "organized-rack": 5 }),
    } as Pick<GameState, "equipment" | "upgrades">)).toBe(100);
  });

  it("caps equipment wear reduction, repair speed and sword work at the approved values", () => {
    const maximum = levelsWith({
      "pre-event-check": 5,
      checklist: 5,
      "all-fixed": 5,
      "maintenance-kit": 5,
      "equipment-register": 5,
      "essential-parts": 5,
    });
    expect(getUpgradeEffectTotal(maximum, "equipmentWearReduction")).toBeCloseTo(0.5);
    expect(getUpgradeEffectTotal(maximum, "equipmentAutomationMultiplier")).toBe(1);
    expect(getEquipmentSwordRepairWork(maximum)).toBe(75);
  });
});

describe("Teaching branch", () => {
  it("keeps the first two Master of none levels and adds the three new effects", () => {
    const firstLevel = levelsWith({ "instructor-versatility": 1 });
    const secondLevel = levelsWith({ "instructor-versatility": 2 });
    const thirdLevel = levelsWith({ "instructor-versatility": 3 });
    const fourthLevel = levelsWith({ "instructor-versatility": 4 });
    const fifthLevel = levelsWith({ "instructor-versatility": 5 });
    const sis = UPGRADE_DEFINITIONS.find(
      (definition) => definition.id === "sis-accreditation",
    )!;

    expect(getInstructorBranchCapacityBonus(firstLevel)).toBe(1);
    expect(getInstructorBranchCapacityBonus(secondLevel)).toBe(2);
    expect(getInstructorBranchCapacityBonus(fifthLevel)).toBe(2);
    expect(getTrainingExamSuccessChanceBonus(secondLevel)).toBe(0);
    expect(getTrainingExamSuccessChanceBonus(thirdLevel)).toBeCloseTo(0.1);
    expect(getTrainingExamSuccessChanceBonus(fourthLevel)).toBeCloseTo(0.2);
    expect(getTrainingExamSuccessChanceBonus(fifthLevel)).toBeCloseTo(0.2);
    expect(areAllFormBranchesUnlocked(fourthLevel)).toBe(false);
    expect(areAllFormBranchesUnlocked(fifthLevel)).toBe(true);
    expect(sis.requiredBranchPoints).toBe(9);
  });

  it("merges Preparazione agonistica into Nessun Rancore before PagoSport", () => {
    expect(definitionsFor("instructors").map((definition) => definition.id)).toEqual([
      "talent-eye",
      "technical-arena",
      "instructor-versatility",
      "e-learning",
      "sis-accreditation",
      "cost-of-service",
      "promiscuous-instructor",
      "agonist-course-intensity",
      "pagosport",
    ]);
    const intensity = UPGRADE_DEFINITIONS.find(
      (definition) => definition.id === "agonist-course-intensity",
    )!;
    expect(intensity.title).toBe("Nessun Rancore");
    expect(intensity.emphasizedTitlePart).toBe("Rancor");
    expect(intensity.maxLevel).toBe(10);
    expect(intensity.requiredBranchPoints).toBe(28);
    expect(intensity.requiredUpgradeLevels).toEqual({ "technical-arena": 3 });
    expect(Array.from({ length: intensity.maxLevel }, (_, level) =>
      catalogueCost(intensity, level)
    )).toEqual([
      25_000, 37_500, 56_000, 84_000, 127_000, 190_000, 285_000, 427_000, 641_000, 961_000,
    ]);
  });

  it("applies SIS speed, course discounts, group teaching and PagoSport cumulatively", () => {
    const levels = levelsWith({
      "sis-accreditation": 4,
      "cost-of-service": 5,
      "promiscuous-instructor": 6,
      pagosport: 3,
    });
    expect(getSISTechnicianCourseSpeedBonus(levels)).toBeCloseTo(0.3);
    expect(getQualifyingCourseCostMultiplier(levels)).toBe(0.75);
    expect(getAnnualFormTrainingLimit(levels)).toBe(3);
    expect(getPagoSportTechnicianSpeedBonus(levels)).toBe(0.5);
    expect(getPagoSportAllCourseSpeedBonus(levels)).toBe(0.5);
  });

  it("unlocks the course at level one and applies the two progressions at their levels", () => {
    const initial = createInitialUpgradeLevels();
    const levelOne = levelsWith({ "agonist-course-intensity": 1 });
    const levelTwo = levelsWith({ "agonist-course-intensity": 2 });
    const levelFour = levelsWith({ "agonist-course-intensity": 4 });
    const levelFive = levelsWith({ "agonist-course-intensity": 5 });
    const levelSix = levelsWith({ "agonist-course-intensity": 6 });
    const levelNine = levelsWith({ "agonist-course-intensity": 9 });
    const levelTen = levelsWith({ "agonist-course-intensity": 10 });

    expect(isAgonistCourseUnlocked(initial)).toBe(false);
    expect(isAgonistCourseUnlocked(levelOne)).toBe(true);
    expect(isAthleticPreparationUnlocked(initial)).toBe(false);
    expect(isAthleticPreparationUnlocked(levelOne)).toBe(false);
    expect(getAgonistCourseMaximumStatGain(levelOne)).toBe(1);
    expect(getUpgradeEffectTotal(levelOne, "athleticPreparationPower")).toBe(0);
    expect(getAgonistCourseMaximumStatGain(levelTwo)).toBe(2);
    expect(getAgonistCourseMaximumStatGain(levelFour)).toBe(4);
    expect(isAthleticPreparationUnlocked(levelFour)).toBe(false);
    expect(isAthleticPreparationUnlocked(levelFive)).toBe(true);
    expect(getUpgradeEffectTotal(levelFive, "athleticPreparationPower")).toBe(0);
    expect(getAgonistCourseMaximumStatGain(levelSix)).toBe(4);
    expect(getUpgradeEffectTotal(levelSix, "athleticPreparationPower")).toBeCloseTo(0.1);
    expect(getAgonistCourseMaximumStatGain(levelNine)).toBe(4);
    expect(getUpgradeEffectTotal(levelNine, "athleticPreparationPower")).toBeCloseTo(0.4);
    expect(getAgonistCourseMaximumStatGain(levelTen)).toBe(5);
    expect(getUpgradeEffectTotal(levelTen, "athleticPreparationPower")).toBeCloseTo(0.5);
  });
});

describe("prerequisites and secret paths", () => {
  it("opens nodes by points spent anywhere in their branch", () => {
    const find = (id: UpgradeId) => UPGRADE_DEFINITIONS.find((definition) => definition.id === id)!;
    const review = find("instant-review");
    // 11 points of Scrittura in any nodes open Revisione istantanea.
    const scattered = levelsWith({ "comfortable-keyboard": 5, "writing-rhythm": 2, "quick-phrases": 3, "automatic-signature": 1 });
    expect(getUpgradeCategoryPoints(scattered, "speed")).toBe(11);
    expect(getMissingUpgradeRequirement(scattered, review)).toBeUndefined();
    expect(getMissingUpgradeRequirement(levelsWith({ "comfortable-keyboard": 5 }), review)).toMatchObject({
      kind: "points", category: "speed", required: 11, current: 5,
    });
    // Hidden legacy nodes never count.
    expect(getUpgradeCategoryPoints(levelsWith({ "athletic-preparation": 5 }), "instructors")).toBe(0);
  });

  it("keeps only the narrative links", () => {
    const find = (id: UpgradeId) => UPGRADE_DEFINITIONS.find((definition) => definition.id === id)!;
    const memorable = find("memorable-experience");
    const welcome = levelsWith({ "welcome-procedure": 5, "clear-material": 5, "tested-intro": 5, "prepared-room": 5, "dedicated-helper": 5, "order-welcome": 3 });
    expect(getMissingUpgradeRequirement(welcome, memorable)).toMatchObject({ kind: "points", category: "instructors", required: 10 });
    expect(getMissingUpgradeRequirement({ ...welcome, "technical-arena": 5, "instructor-versatility": 5 }, memorable)).toBeUndefined();
    expect(find("operational-priorities").requiredUpgradeLevels).toEqual({ "collaborator-shifts": 1 });
    expect(Object.keys(find("all-fixed").requiredUpgradeLevels ?? {})).toHaveLength(8);
    expect(find("e-learning").requiredUnlocks).toEqual(["forms"]);
    const linked = UPGRADE_DEFINITIONS.filter((definition) => definition.requiredUpgradeLevels).map((definition) => definition.id);
    expect(linked.sort()).toEqual(["agonist-course-intensity", "all-fixed", "jukebox", "operational-priorities"]);
    expect(definitionsFor("equipment").slice(0, 2).map((definition) => definition.id)).toEqual(["official-supplier", "jukebox"]);
    expect(find("jukebox").requiredUpgradeLevels).toEqual({ "official-supplier": 1 });
  });

  it("stores Corso X and ToccoDiGilo only in the secret row with their hints", () => {
    const secrets = definitionsFor("secrets");
    expect(secrets.map((definition) => definition.title)).toEqual(["Corso X", "ToccoDiGilo"]);
    expect(secrets.map((definition) => definition.secretHint)).toEqual([
      "Vincere il torneo più superbo dell'anno è solo l'inizio",
      "Esistono forze più grandi di quanto avresti mai potuto immaginare",
    ]);
  });
});

describe("Il tempo è denaro", () => {
  it("allows 2× to 5× from one to four schools founded and +10% Fondi at five, at fixed prices", () => {
    const node = getUpgradeDefinition("time-is-money")!;
    expect(node.category).toBe("network");
    expect(getRequiredNetworkSchools(node, 0)).toBe(1);
    expect([0, 1, 2, 3, 4].map((level) => getRequiredNetworkSchools(node, level))).toEqual([1, 2, 3, 4, 5]);
    expect([0, 1, 2, 3, 4].map((level) => getUpgradeCost(node, level, createInitialUpgradeLevels()))).toEqual([
      25_000, 150_000, 500_000, 1_000_000, 2_000_000,
    ]);
    expect(getMaxGameSpeed(createInitialUpgradeLevels())).toBe(1);
    expect(getMaxGameSpeed({ ...createInitialUpgradeLevels(), "time-is-money": 1 })).toBe(2);
    expect(getMaxGameSpeed({ ...createInitialUpgradeLevels(), "time-is-money": 2 })).toBe(3);
    expect(getMaxGameSpeed({ ...createInitialUpgradeLevels(), "time-is-money": 4 })).toBe(5);
  });
});
