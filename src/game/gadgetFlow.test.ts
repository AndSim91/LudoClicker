import { describe, expect, it } from "vitest";
import {
  GADGET_DEFINITIONS,
  GADGET_PROJECT_UNLOCK_SALES,
  getGadgetRevisionCost,
  getGadgetWorkRequirement,
} from "../content/gadgets";
import { createInitialCollaboratorMastery } from "../content/mastery";
import { GAME_CONFIG } from "./config";
import {
  completeGadgetMinigame,
  dismissGadgetMinigameResult,
  processGadgets,
  startGadgetMinigame,
  startGadgetProject,
  sellGadgetsAtEvent,
  startGadgetRevision,
  unlockGadgetSector,
  unlockGadgetSectorFromTournamentResult,
} from "./gadgetFlow";
import { getEstimatedMonthlyGadgetIncome } from "./gadgetIncomeEstimate";
import {
  getGadgetAudience,
  getGadgetExtraMonthlyAttemptCapacity,
  getGadgetMonthlyAttemptCapacity,
  getGadgetWorkSpeed,
} from "./gadgetEconomy";
import { createInitialState } from "./initialState";
import type {
  Collaborator,
  GadgetProductState,
  GadgetRarityState,
  GameState,
  TournamentResult,
} from "./types";

function gadgetCollaborator(id = "gadget-collaborator"): Collaborator {
  return {
    id,
    contactId: `contact-${id}`,
    displayName: "Collaboratore Gadget",
    joinedAt: 1_000,
    forms: [],
    instructorForms: [],
    assignment: "gadget",
    mastery: createInitialCollaboratorMastery(),
    rarity: "ultra-rare",
  };
}

function unlockedState(): GameState {
  const initial = createInitialState(1_000, "Manager");
  const state = unlockGadgetSector({
    ...initial,
    school: {
      ...initial.school,
      activeMembers: 10_000,
      peakActiveMembers: 10_000,
      euros: 200_000,
    },
    collaborators: [gadgetCollaborator()],
  }, 1_000);

  // Questi test verificano il ciclo completo del Polsino; lo rendiamo
  // disponibile esplicitamente, perché il primo prodotto del catalogo ora è
  // il Portachiavi.
  return {
    ...state,
    gadgets: {
      ...state.gadgets,
      products: {
        ...state.gadgets.products,
        wristband: {
          ...state.gadgets.products.wristband,
          unlocked: true,
        },
      },
    },
  };
}

function withCommonRarity(
  product: GadgetProductState,
  rarity: Partial<GadgetRarityState>,
  productState: Partial<GadgetProductState> = {},
): GadgetProductState {
  return {
    ...product,
    ...productState,
    rarities: {
      ...product.rarities,
      common: {
        ...product.rarities.common,
        unlocked: true,
        ...rarity,
      },
    },
  };
}

function commonRarity(
  state: GameState,
  productId: keyof GameState["gadgets"]["products"],
): GadgetRarityState {
  return state.gadgets.products[productId].rarities.common;
}

function completeCurrentWork(state: GameState): GameState {
  const work = state.gadgets.activeWorks[0];
  const remaining = getGadgetWorkRequirement(work.productId, work.kind, work.rarity) -
    work.completedWorkMs;
  return processGadgets(state, remaining / getGadgetWorkSpeed(state, work.kind), 2_000);
}

function tournamentResult(
  level: TournamentResult["level"],
  ownedArenaWinner: boolean,
): TournamentResult {
  return {
    id: "result",
    level,
    season: 1,
    completedAt: 1_000,
    participants: [{
      id: "arena-winner",
      ownedContactId: ownedArenaWinner ? "owned" : undefined,
      firstName: "Ada",
      lastName: "Arena",
      schoolName: "Scuola",
      city: "Genova",
      rarity: "rare",
      numericForms: 1,
      experience: 0,
      arenaBase: 1,
      styleBase: 1,
      arenaPreparation: 1,
      stylePreparation: 1,
      condition: 1,
    }],
    matches: [],
    groupStandings: [],
    arenaRanking: ["arena-winner"],
    styleRanking: ["arena-winner"],
    arenaPodium: [],
    stylePodium: [],
    qualifiers: [],
    rewards: [],
    secretLegendaryDefeatedIds: [],
  };
}

describe("Gadget flow", () => {
  it("unlocks only after an owned victory at the Nazionale (13/10/2026)", () => {
    const initial = createInitialState(1_000, "Manager");

    expect(unlockGadgetSectorFromTournamentResult(
      initial,
      tournamentResult("champions", true),
      2_000,
    )).toBe(initial);
    expect(unlockGadgetSectorFromTournamentResult(
      initial,
      tournamentResult("academy", true),
      2_000,
    )).toBe(initial);
    expect(unlockGadgetSectorFromTournamentResult(
      initial,
      tournamentResult("academy", false),
      2_000,
    )).toBe(initial);
    expect(unlockGadgetSectorFromTournamentResult(
      initial,
      tournamentResult("national", true),
      2_000,
    ).unlocks.gadget).toBe(true);
  });

  it("sells at the event stall within the monthly cap of the laboratory (Banchetto, 06/10)", () => {
    const ready = unlockedState();
    const selling: GameState = {
      ...ready,
      gadgets: {
        ...ready.gadgets,
        products: {
          ...ready.gadgets.products,
          wristband: withCommonRarity(
            ready.gadgets.products.wristband,
            { quality: 100 },
            { projectPurchased: true, prototypeCompleted: true, accepted: true },
          ),
        },
      },
    };
    // No level, no stall.
    expect(sellGadgetsAtEvent(selling, 1_000, 2_000)).toBe(selling);

    const stall = { ...selling, upgrades: { ...selling.upgrades, "gadget-event-stall": 5, "time-is-money": 4 } };
    const capacity = getGadgetMonthlyAttemptCapacity(stall);
    const sold = sellGadgetsAtEvent(stall, 1_000_000, 2_000);
    const units = commonRarity(sold, "wristband").unitsSold;
    // 1.000.000 people × 25% would be 250.000 attempts: the month stops at +50% of the lab.
    expect(units).toBe(Math.floor(capacity * 0.5));
    expect(commonRarity(sold, "wristband").extraUnitsSold).toBe(units);
    expect(sold.school.euros).toBeGreaterThan(stall.school.euros);
    expect(sold.gadgets.monthlyRevenue.totals.wristband).toBeCloseTo(sold.school.euros - stall.school.euros);
    expect(sold.gadgets.monthlyRevenue.totals.wristband).toBeCloseTo(commonRarity(sold, "wristband").totalProfit * 1.2);
    expect(sellGadgetsAtEvent(sold, 1_000, 3_000)).toBe(sold);

    // Small events add up through the fractional buffer instead of rounding to zero.
    // (a bigger laboratory, so the monthly cap does not bind here)
    let small = {
      ...stall,
      collaborators: Array.from({ length: 20 }, (_, index) => gadgetCollaborator(`g${index}`)),
    };
    expect(getGadgetMonthlyAttemptCapacity(small) * 0.5).toBeGreaterThan(10);
    for (let event = 0; event < 20; event += 1) small = sellGadgetsAtEvent(small, 2, 2_000 + event);
    expect(commonRarity(small, "wristband").unitsSold).toBe(10);

    // Without Gadget collaborators the laboratory prepares nothing to sell.
    const noLab = { ...stall, collaborators: [] };
    expect(sellGadgetsAtEvent(noLab, 1_000, 2_000)).toBe(noLab);
  });

  it("charges the project, completes it with collaborators and never lowers quality", () => {
    const ready = unlockedState();
    const paid = startGadgetProject(ready, "wristband");

    expect(paid.school.euros).toBe(
      ready.school.euros - GADGET_DEFINITIONS.wristband.projectCost,
    );
    expect(paid.gadgets.products.wristband.projectPurchased).toBe(true);

    const prototypeReady = completeCurrentWork(paid);
    expect(prototypeReady.gadgets.activeWorks).toEqual([]);
    expect(prototypeReady.gadgets.minigame).toMatchObject({
      productId: "wristband",
      status: "ready",
    });

    const firstResult = completeGadgetMinigame(
      startGadgetMinigame(prototypeReady, "wristband"),
      "wristband",
      75,
    );
    expect(commonRarity(firstResult, "wristband").quality).toBe(75);

    const revisionStarted = startGadgetRevision(firstResult, "wristband");
    expect(revisionStarted.school.euros).toBe(
      firstResult.school.euros - getGadgetRevisionCost("wristband"),
    );
    const revised = completeGadgetMinigame(
      startGadgetMinigame(completeCurrentWork(revisionStarted), "wristband"),
      "wristband",
      20,
    );
    expect(commonRarity(revised, "wristband").quality).toBe(75);
    expect(revised.gadgets.minigame?.score).toBe(20);
  });

  it("pauses paid development at zero productivity and resumes without losing work", () => {
    const initial = unlockedState();
    const withoutStaff = { ...initial, collaborators: [] };
    const paid = startGadgetProject(withoutStaff, "wristband");
    const paused = processGadgets(paid, 60_000, 61_000);

    expect(paused.gadgets.activeWorks[0]?.completedWorkMs).toBe(0);

    const staffed = { ...paused, collaborators: [gadgetCollaborator()] };
    expect(completeCurrentWork(staffed).gadgets.minigame?.status).toBe("ready");
  });

  it.each([
    { collaborators: 12, ordinaryIntervalMs: 2_500, extraIntervalMs: 25_000 / 3 },
    { collaborators: 15, ordinaryIntervalMs: 2_000, extraIntervalMs: 20_000 / 3 },
  ])(
    "uses the strengthened commercial cadence of $ordinaryIntervalMs ms with $collaborators collaborators",
    ({ collaborators, ordinaryIntervalMs, extraIntervalMs }) => {
      const initial = unlockedState();
      const staffed: GameState = {
        ...initial,
        collaborators: Array.from(
          { length: collaborators },
          (_, index) => gadgetCollaborator(`gadget-collaborator-${index}`),
        ),
      };
      const product = staffed.gadgets.products.wristband;
      const selling: GameState = {
        ...staffed,
        gadgets: {
          ...staffed.gadgets,
          products: {
            ...staffed.gadgets.products,
            wristband: withCommonRarity(
              product,
              { quality: 100 },
              { projectPurchased: true, prototypeCompleted: true, accepted: true },
            ),
          },
        },
      };
      const audience = getGadgetAudience(selling);
      const extra: GameState = {
        ...selling,
        gadgets: {
          ...selling.gadgets,
          products: {
            ...selling.gadgets.products,
            wristband: withCommonRarity(
              selling.gadgets.products.wristband,
              { unitsSold: audience },
            ),
          },
        },
      };

      expect(getGadgetMonthlyAttemptCapacity(selling)).toBeCloseTo(
        GAME_CONFIG.gameMonthMs / ordinaryIntervalMs,
      );
      expect(getGadgetExtraMonthlyAttemptCapacity(selling)).toBeCloseTo(
        GAME_CONFIG.gameMonthMs / extraIntervalMs,
      );
      expect(commonRarity(processGadgets(
        selling,
        ordinaryIntervalMs - 1,
        ordinaryIntervalMs,
      ), "wristband").unitsSold).toBe(0);
      expect(commonRarity(processGadgets(
        selling,
        ordinaryIntervalMs,
        ordinaryIntervalMs + 1,
      ), "wristband").unitsSold).toBe(1);
      expect(commonRarity(processGadgets(
        extra,
        extraIntervalMs - 1,
        extraIntervalMs,
      ), "wristband").unitsSold).toBe(audience);
      expect(commonRarity(processGadgets(
        extra,
        extraIntervalMs,
        extraIntervalMs + 1,
      ), "wristband").unitsSold).toBe(audience + 1);
    },
  );

  it("sells from the shared audience and credits the quality-based net profit", () => {
    const initial = unlockedState();
    const product = initial.gadgets.products.wristband;
    const selling: GameState = {
      ...initial,
      gadgets: {
        ...initial.gadgets,
        products: {
          ...initial.gadgets.products,
          wristband: withCommonRarity(
            product,
            { quality: 100 },
            { projectPurchased: true, prototypeCompleted: true, accepted: true },
          ),
        },
      },
    };

    const sold = processGadgets(
      selling,
      GAME_CONFIG.gameMonthMs,
      61_000,
    );

    expect(getGadgetAudience(selling)).toBe(1_000);
    expect(commonRarity(sold, "wristband").unitsSold).toBe(2);
    expect(commonRarity(sold, "wristband").totalProfit).toBe(60);
    expect(sold.school.euros).toBe(selling.school.euros + 60);
    expect(sold.gadgets.monthlyRevenue.totals.wristband).toBe(60);
    expect(getEstimatedMonthlyGadgetIncome(selling)).toBe(60);
  });

  it("multiplies gadget sales by the Business Strategy Reputation branch", () => {
    const initial = unlockedState();
    const product = initial.gadgets.products.wristband;
    const selling: GameState = {
      ...initial,
      network: { ...initial.network, reputationUpgrades: { socialGadgets: 4 } },
      gadgets: {
        ...initial.gadgets,
        products: {
          ...initial.gadgets.products,
          wristband: withCommonRarity(
            product,
            { quality: 100 },
            { projectPurchased: true, prototypeCompleted: true, accepted: true },
          ),
        },
      },
    };

    const sold = processGadgets(selling, GAME_CONFIG.gameMonthMs, 61_000);

    // +25% a punto (15/10): 4 punti = ×2 sui 60 € della stessa vendita.
    expect(commonRarity(sold, "wristband").totalProfit).toBe(120);
    expect(sold.school.euros).toBe(selling.school.euros + 120);
  });

  it("keeps quality zero non-sellable and unlocks the next project at 100 sales", () => {
    const initial = unlockedState();
    const baseProduct = initial.gadgets.products.wristband;
    const zeroQuality: GameState = {
      ...initial,
      gadgets: {
        ...initial.gadgets,
        products: {
          ...initial.gadgets.products,
          wristband: withCommonRarity(
            baseProduct,
            { quality: 0 },
            { projectPurchased: true, prototypeCompleted: true, accepted: true },
          ),
        },
      },
    };
    expect(commonRarity(
      processGadgets(zeroQuality, 60_000, 61_000),
      "wristband",
    ).unitsSold).toBe(0);

    const nearlyUnlocked: GameState = {
      ...zeroQuality,
      gadgets: {
        ...zeroQuality.gadgets,
        products: {
          ...zeroQuality.gadgets.products,
          wristband: withCommonRarity(
            zeroQuality.gadgets.products.wristband,
            {
              quality: 100,
              unitsSold: GADGET_PROJECT_UNLOCK_SALES - 1,
            },
          ),
        },
      },
    };
    const unlocked = processGadgets(
      nearlyUnlocked,
      GAME_CONFIG.gameMonthMs,
      61_000,
    );
    expect(commonRarity(unlocked, "wristband").unitsSold).toBe(101);
    expect(unlocked.gadgets.products.mug.unlocked).toBe(true);
  });

  it("continues beyond the audience through extra sales", () => {
    const initial = unlockedState();
    const audience = getGadgetAudience(initial);
    const saturated: GameState = {
      ...initial,
      gadgets: {
        ...initial.gadgets,
        products: {
          ...initial.gadgets.products,
          wristband: withCommonRarity(
            initial.gadgets.products.wristband,
            { quality: 100, unitsSold: audience },
            { projectPurchased: true, prototypeCompleted: true, accepted: true },
          ),
        },
      },
    };

    const almostSold = processGadgets(
      saturated,
      GAME_CONFIG.gameMonthMs * 1.5,
      541_000,
    );
    expect(commonRarity(almostSold, "wristband").unitsSold).toBe(audience);

    const sold = processGadgets(
      almostSold,
      GAME_CONFIG.gameMonthMs / 6,
      601_000,
    );
    expect(commonRarity(sold, "wristband").unitsSold).toBe(audience + 1);
    expect(commonRarity(sold, "wristband").extraUnitsSold).toBe(1);
    expect(commonRarity(sold, "wristband").totalProfit).toBe(30);
    expect(getEstimatedMonthlyGadgetIncome(almostSold)).toBe(30);
  });

  it("keeps ordinary and extra sales active for different products", () => {
    const initial = unlockedState();
    const audience = getGadgetAudience(initial);
    const selling: GameState = {
      ...initial,
      gadgets: {
        ...initial.gadgets,
        products: {
          ...initial.gadgets.products,
          wristband: withCommonRarity(
            initial.gadgets.products.wristband,
            { quality: 100, unitsSold: audience },
            { projectPurchased: true, prototypeCompleted: true, accepted: true },
          ),
          mug: withCommonRarity(
            initial.gadgets.products.mug,
            { quality: 100 },
            {
              unlocked: true,
              projectPurchased: true,
              prototypeCompleted: true,
              accepted: true,
            },
          ),
        },
      },
    };

    const sold = processGadgets(
      selling,
      GAME_CONFIG.gameMonthMs * 10,
      601_000,
    );

    expect(commonRarity(sold, "wristband").unitsSold).toBe(audience + 6);
    expect(commonRarity(sold, "wristband").extraUnitsSold).toBe(6);
    expect(commonRarity(sold, "mug").unitsSold).toBe(20);
  });

  it("returns a product to ordinary sales when its audience grows", () => {
    const initial = unlockedState();
    const audience = getGadgetAudience(initial);
    const saturated: GameState = {
      ...initial,
      gadgets: {
        ...initial.gadgets,
        products: {
          ...initial.gadgets.products,
          wristband: withCommonRarity(
            initial.gadgets.products.wristband,
            { quality: 100, unitsSold: audience },
            { projectPurchased: true, prototypeCompleted: true, accepted: true },
          ),
        },
      },
    };
    const largerAudience = {
      ...saturated,
      school: {
        ...saturated.school,
        activeMembers: saturated.school.activeMembers + 100,
        peakActiveMembers: saturated.school.peakActiveMembers + 100,
      },
    };
    expect(commonRarity(processGadgets(
      largerAudience,
      GAME_CONFIG.gameMonthMs,
      61_000,
    ), "wristband").unitsSold).toBe(audience + 2);
  });

  it("keeps extra sales separate when the reachable audience grows", () => {
    const initial = unlockedState();
    const audience = getGadgetAudience(initial);
    const saturated: GameState = {
      ...initial,
      gadgets: {
        ...initial.gadgets,
        products: {
          ...initial.gadgets.products,
          wristband: withCommonRarity(
            initial.gadgets.products.wristband,
            { quality: 100, unitsSold: audience },
            { projectPurchased: true, prototypeCompleted: true, accepted: true },
          ),
        },
      },
    };
    const withExtraSale = processGadgets(
      saturated,
      GAME_CONFIG.gameMonthMs * 2,
      121_000,
    );
    expect(commonRarity(withExtraSale, "wristband")).toMatchObject({
      unitsSold: audience + 1,
      extraUnitsSold: 1,
    });

    const largerAudience: GameState = {
      ...withExtraSale,
      school: {
        ...withExtraSale.school,
        activeMembers: withExtraSale.school.activeMembers + 100,
        peakActiveMembers: withExtraSale.school.peakActiveMembers + 100,
      },
    };
    const soldToNewAudience = processGadgets(
      largerAudience,
      GAME_CONFIG.gameMonthMs,
      181_000,
    );
    expect(commonRarity(soldToNewAudience, "wristband")).toMatchObject({
      unitsSold: audience + 3,
      extraUnitsSold: 1,
    });
  });

  it("puts every finished prototype on sale at once, even at zero quality (15/10/2026)", () => {
    const ready = completeCurrentWork(startGadgetProject(unlockedState(), "wristband"));
    const accepted = completeGadgetMinigame(
      startGadgetMinigame(ready, "wristband"),
      "wristband",
      0,
    );

    expect(accepted.gadgets.products.wristband.accepted).toBe(true);
    expect(commonRarity(accepted, "wristband").quality).toBe(0);
    expect(commonRarity(
      processGadgets(accepted, 60_000, 10_000),
      "wristband",
    ).unitsSold).toBe(0);
  });

  it("uses one shared commercial pool and adds deterministic cross-sales", () => {
    const initial = unlockedState();
    const selling: GameState = {
      ...initial,
      upgrades: {
        ...initial.upgrades,
        "gadget-order-management": 5,
        "gadget-cross-selling": 5,
      },
      gadgets: {
        ...initial.gadgets,
        products: {
          ...initial.gadgets.products,
          wristband: withCommonRarity(
            initial.gadgets.products.wristband,
            { quality: 100 },
            { projectPurchased: true, prototypeCompleted: true, accepted: true },
          ),
          mug: withCommonRarity(
            initial.gadgets.products.mug,
            { quality: 100 },
            {
              unlocked: true,
              projectPurchased: true,
              prototypeCompleted: true,
              accepted: true,
            },
          ),
        },
      },
    };

    const sold = processGadgets(
      selling,
      GAME_CONFIG.gameMonthMs * 5,
      301_000,
    );
    const wristbands = commonRarity(sold, "wristband").unitsSold;
    const mugs = commonRarity(sold, "mug").unitsSold;

    expect(wristbands + mugs).toBe(25);
    expect(sold.gadgets.crossSellRemainder).toBe(0);
    expect(commonRarity(sold, "wristband").totalProfit).toBe(390);
    expect(commonRarity(sold, "mug").totalProfit).toBe(480);
  });

  it("never turns a cross-sale into another unit of the same product", () => {
    const initial = unlockedState();
    const audience = getGadgetAudience(initial);
    const selling: GameState = {
      ...initial,
      upgrades: {
        ...initial.upgrades,
        "gadget-order-management": 5,
        "gadget-cross-selling": 5,
      },
      gadgets: {
        ...initial.gadgets,
        products: {
          ...initial.gadgets.products,
          wristband: withCommonRarity(
            initial.gadgets.products.wristband,
            { quality: 100 },
            { projectPurchased: true, prototypeCompleted: true, accepted: true },
          ),
          mug: withCommonRarity(
            initial.gadgets.products.mug,
            { quality: 100, unitsSold: audience },
            {
              unlocked: true,
              projectPurchased: true,
              prototypeCompleted: true,
              accepted: true,
            },
          ),
        },
      },
    };

    const sold = processGadgets(
      selling,
      GAME_CONFIG.gameMonthMs * 4.5,
      271_000,
    );

    expect(commonRarity(sold, "wristband").unitsSold).toBe(23);
    expect(commonRarity(sold, "mug")).toMatchObject({
      unitsSold: audience + 5,
      extraUnitsSold: 5,
    });
    expect(sold.gadgets.crossSellRemainder).toBeCloseTo(0.75);
  });

  it("stores a guaranteed rarity opportunity and unlocks Rare only above 50%", () => {
    const initial = unlockedState();
    const ready: GameState = {
      ...initial,
      gadgets: {
        ...initial.gadgets,
        products: {
          ...initial.gadgets.products,
          wristband: withCommonRarity(
            initial.gadgets.products.wristband,
            { quality: 100, unitsSold: 750 },
            { projectPurchased: true, prototypeCompleted: true, accepted: true },
          ),
        },
      },
    };

    const revision = startGadgetRevision(ready, "wristband");
    expect(revision.gadgets.activeWorks[0]).toMatchObject({
      rarity: "common",
      opportunityRarity: "rare",
    });

    const result = completeGadgetMinigame(
      startGadgetMinigame(completeCurrentWork(revision), "wristband"),
      "wristband",
      51,
    );

    expect(result.gadgets.minigame?.unlockedRarity).toBe("rare");
    expect(commonRarity(result, "wristband").quality).toBe(100);
    expect(result.gadgets.products.wristband.rarities.rare).toMatchObject({
      unlocked: true,
      quality: 51,
      unitsSold: 0,
      totalProfit: 0,
    });
  });

  it("unlocks the offered rarity at exactly 50%, like «Salta» (15/10/2026), not below", () => {
    const initial = unlockedState();
    const ready: GameState = {
      ...initial,
      gadgets: {
        ...initial.gadgets,
        products: {
          ...initial.gadgets.products,
          wristband: withCommonRarity(
            initial.gadgets.products.wristband,
            { quality: 75, unitsSold: 830 },
            { projectPurchased: true, prototypeCompleted: true, accepted: true },
          ),
        },
      },
    };

    const result = completeGadgetMinigame(
      startGadgetMinigame(
        completeCurrentWork(startGadgetRevision(ready, "wristband")),
        "wristband",
      ),
      "wristband",
      49,
    );

    expect(result.gadgets.minigame?.opportunityRarity).toBe("rare");
    expect(result.gadgets.minigame?.unlockedRarity).toBeUndefined();
    expect(result.gadgets.products.wristband.rarities.rare.unlocked).toBe(false);
    expect(commonRarity(result, "wristband").quality).toBe(75);

    const fifty = completeGadgetMinigame(
      startGadgetMinigame(
        completeCurrentWork(startGadgetRevision(ready, "wristband")),
        "wristband",
      ),
      "wristband",
      50,
    );
    expect(fifty.gadgets.products.wristband.rarities.rare.unlocked).toBe(true);
  });

  it("shares sales capacity across rarity variants and applies their value multiplier", () => {
    const initial = unlockedState();
    const product = withCommonRarity(
      initial.gadgets.products.wristband,
      { quality: 100 },
      { projectPurchased: true, prototypeCompleted: true, accepted: true },
    );
    const selling: GameState = {
      ...initial,
      gadgets: {
        ...initial.gadgets,
        products: {
          ...initial.gadgets.products,
          wristband: {
            ...product,
            rarities: {
              ...product.rarities,
              rare: { ...product.rarities.rare, unlocked: true, quality: 100 },
            },
          },
        },
      },
    };

    const sold = processGadgets(
      selling,
      GAME_CONFIG.gameMonthMs * 2,
      121_000,
    );

    expect(commonRarity(sold, "wristband")).toMatchObject({
      unitsSold: 2,
      totalProfit: 60,
    });
    expect(sold.gadgets.products.wristband.rarities.rare).toMatchObject({
      unitsSold: 2,
      totalProfit: 90,
    });
    expect(sold.school.euros).toBe(selling.school.euros + 150);
  });

  it("unlocks the next Gadget from total family sales across rarities", () => {
    const initial = unlockedState();
    const product = withCommonRarity(
      initial.gadgets.products.wristband,
      { quality: 100, unitsSold: 60 },
      { projectPurchased: true, prototypeCompleted: true, accepted: true },
    );
    const selling: GameState = {
      ...initial,
      gadgets: {
        ...initial.gadgets,
        products: {
          ...initial.gadgets.products,
          wristband: {
            ...product,
            rarities: {
              ...product.rarities,
              rare: {
                ...product.rarities.rare,
                unlocked: true,
                quality: 100,
                unitsSold: 39,
              },
            },
          },
        },
      },
    };

    const sold = processGadgets(
      selling,
      GAME_CONFIG.gameMonthMs * 2,
      121_000,
    );

    expect(
      commonRarity(sold, "wristband").unitsSold +
        sold.gadgets.products.wristband.rarities.rare.unitsSold,
    ).toBeGreaterThanOrEqual(GADGET_PROJECT_UNLOCK_SALES);
    expect(sold.gadgets.products.mug.unlocked).toBe(true);
  });
});

describe("Multitasking", () => {
  function twoProducts(level: number): GameState {
    const state = unlockedState();
    return {
      ...state,
      upgrades: { ...state.upgrades, multitasking: level },
      gadgets: {
        ...state.gadgets,
        products: {
          ...state.gadgets.products,
          keychain: { ...state.gadgets.products.keychain, unlocked: true },
          mug: { ...state.gadgets.products.mug, unlocked: true },
        },
      },
    };
  }

  it("runs one work per bench, each at full speed, and queues the collaudi", () => {
    const single = startGadgetProject(startGadgetProject(twoProducts(0), "wristband"), "keychain");
    expect(single.gadgets.activeWorks).toHaveLength(1);

    let state = twoProducts(2);
    for (const productId of ["wristband", "keychain", "mug"] as const) {
      state = startGadgetProject(state, productId);
    }
    expect(state.gadgets.activeWorks.map((work) => work.productId)).toEqual(["wristband", "keychain", "mug"]);

    const longest = Math.max(...state.gadgets.activeWorks.map((work) =>
      getGadgetWorkRequirement(work.productId, work.kind, work.rarity)));
    const done = processGadgets(state, longest / getGadgetWorkSpeed(state, "development"), 2_000);
    expect(done.gadgets.activeWorks).toEqual([]);
    expect(done.gadgets.minigame?.productId).toBe("wristband");
    expect(done.gadgets.minigameQueue?.map((queued) => queued.productId)).toEqual(["keychain", "mug"]);

    const played = completeGadgetMinigame(startGadgetMinigame(done, "wristband"), "wristband", 80);
    expect(played.gadgets.products.wristband.accepted).toBe(true);
    const accepted = dismissGadgetMinigameResult(played, "wristband");
    expect(accepted.gadgets.minigame?.productId).toBe("keychain");
    expect(accepted.gadgets.minigameQueue?.map((queued) => queued.productId)).toEqual(["mug"]);
  });
});
