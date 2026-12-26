import { withFunds } from "./fundsHistory";
import {
  UPGRADE_DEFINITIONS,
  getUpgradeCost,
  getMaxGameSpeed,
  getRequiredNetworkSchools,
  getUpgradeDefinition,
  hasCompletedUpgradePrerequisites,
  isPermanentUpgrade,
  type UpgradeDefinition,
} from "../content/upgrades";
import { getWritingPower } from "./formulas";
import type { GameState, SecretUpgradeId, UpgradeId } from "./types";

export function discoverSecretUpgrade(
  state: GameState,
  upgradeId: SecretUpgradeId,
): GameState {
  if (state.secretUpgradeDiscoveries.includes(upgradeId)) return state;
  return {
    ...state,
    secretUpgradeDiscoveries: [...state.secretUpgradeDiscoveries, upgradeId],
  };
}

/** Every rule of a purchase except the price: hidden, maxed, locked or undiscovered. */
function canBuyIgnoringFunds(
  state: GameState,
  definition: UpgradeDefinition,
): boolean {
  return !(
    definition.hidden ||
    state.upgrades[definition.id] >= definition.maxLevel ||
    definition.requiredUnlocks?.some((unlock) => !state.unlocks[unlock]) ||
    state.network.schoolCount < (getRequiredNetworkSchools(definition, state.upgrades[definition.id] ?? 0) ?? 0) ||
    (definition.secretHint !== undefined &&
      !state.secretUpgradeDiscoveries.includes(definition.id as SecretUpgradeId)) ||
    (definition.requiredGadgetProduct !== undefined &&
      !state.gadgets.products[definition.requiredGadgetProduct].unlocked) ||
    state.school.fame < definition.requiredFame ||
    state.school.peakActiveMembers < (definition.requiredPeakMembers ?? 0) ||
    !hasCompletedUpgradePrerequisites(state.upgrades, definition)
  );
}

export function buyUpgrade(state: GameState, upgradeId: UpgradeId): GameState {
  const definition = getUpgradeDefinition(upgradeId);
  if (!definition || !canBuyIgnoringFunds(state, definition)) return state;
  const currentLevel = state.upgrades[upgradeId];
  const cost = getUpgradeCost(definition, currentLevel, state.upgrades);
  if (state.school.euros < cost) return state;

  const upgrades = { ...state.upgrades, [upgradeId]: currentLevel + 1 };
  const nextState: GameState = {
    ...state,
    school: withFunds(state.school, state.school.euros - cost, "upgrade", `Upgrade · ${definition.title} · Liv. ${currentLevel + 1}`),
    upgrades,
  };
  return {
    ...nextState,
    player: { ...nextState.player, writingPower: getWritingPower(nextState) },
  };
}

export interface BuyAllPlan {
  /** Purchases in order, as «Compra tutto» makes them. */
  purchases: UpgradeId[];
  /** Final levels for the preview, without replaying the purchases. */
  levels: GameState["upgrades"];
  /** Euros spent. */
  total: number;
  /** The same purchases happen for any balance in [minEuros, maxEuros). */
  minEuros: number;
  maxEuros: number;
}

// Secret paths stay a deliberate choice, except the permanent ones (15/10): bought once for the whole career.
const BUY_ALL_DEFINITIONS = UPGRADE_DEFINITIONS.filter(
  (definition) => !definition.optional && (definition.category !== "secrets" || isPermanentUpgrade(definition.id)),
);

/**
 * The next node the automatic buying picks, with its price at these levels: the
 * cheapest node the rules allow, but a permanent upgrade the funds can pay comes
 * first (Andrea, 15/10), so it is never left behind for cheaper levels.
 */
export function findCheapestPurchase(
  state: GameState,
  funds = Infinity,
): { id: UpgradeId; cost: number } | undefined {
  return getPurchaseOptions(state, funds).next;
}

function getPurchaseOptions(state: GameState, funds: number) {
  let cheapest: { id: UpgradeId; cost: number } | undefined;
  let permanent: { id: UpgradeId; cost: number } | undefined;
  for (const definition of BUY_ALL_DEFINITIONS) {
    const cost = getUpgradeCost(definition, state.upgrades[definition.id], state.upgrades);
    // Strictly cheaper: on a tie the earlier node in the catalogue wins, as before.
    const takesCheapest = !cheapest || cost < cheapest.cost;
    const takesPermanent = isPermanentUpgrade(definition.id) &&
      (!permanent || cost < permanent.cost);
    if (!(takesCheapest || takesPermanent) || !canBuyIgnoringFunds(state, definition)) continue;
    if (takesCheapest) cheapest = { id: definition.id, cost };
    if (takesPermanent) permanent = { id: definition.id, cost };
  }
  return { next: permanent && permanent.cost <= funds ? permanent : cheapest, permanent };
}

/** «Il tempo è denaro»: the chosen speed, never above what its level allows. */
export function setGameSpeed(state: GameState, speed: number): GameState {
  const allowed = Math.min(getMaxGameSpeed(state.upgrades), Math.max(1, Math.round(speed) || 1));
  if ((state.automation.gameSpeed ?? 1) === allowed) return state;
  return { ...state, automation: { ...state.automation, gameSpeed: allowed } };
}

/** Speed the game runs at for the player: the saved choice within the current level. */
export function getPlayerGameSpeed(state: GameState): number {
  return Math.min(state.automation.gameSpeed ?? 1, getMaxGameSpeed(state.upgrades));
}

/**
 * "Compra tutto": buys the cheapest purchasable upgrade again and again until the
 * funds run out, so the funds go to as many levels as possible. A bought level can
 * open the next node, which then joins the race. Secret paths stay a deliberate choice.
 * Only levels and funds change between purchases, so the plan runs on those alone.
 */
export function planBuyAllUpgrades(state: GameState): BuyAllPlan {
  let levels = state.upgrades;
  let euros = state.school.euros;
  let maxEuros = Infinity;
  const purchases: UpgradeId[] = [];
  for (;;) {
    const view: GameState = levels === state.upgrades ? state : { ...state, upgrades: levels };
    const { next, permanent } = getPurchaseOptions(view, euros);
    const total = state.school.euros - euros;
    // A permanent level can take priority before the next cheap level fits.
    if (permanent && permanent.cost > euros) {
      maxEuros = Math.min(maxEuros, total + permanent.cost);
    }
    if (!next || next.cost > euros) {
      return {
        purchases,
        levels,
        total,
        minEuros: total,
        maxEuros: Math.min(maxEuros, total + (next?.cost ?? Infinity)),
      };
    }
    purchases.push(next.id);
    euros -= next.cost;
    levels = { ...levels, [next.id]: levels[next.id] + 1 };
  }
}

export function buyAllAffordableUpgrades(state: GameState): GameState {
  let current = state;
  for (const upgradeId of planBuyAllUpgrades(state).purchases) {
    current = buyUpgrade(current, upgradeId);
  }
  return current;
}

interface CachedBuyAllPlan {
  plan: BuyAllPlan;
  unlocks: GameState["unlocks"];
  schoolCount: number;
  peakActiveMembers: number;
  secretUpgradeDiscoveries: GameState["secretUpgradeDiscoveries"];
  gadgetProducts: string;
  fameTier: number;
}

const buyAllPlanCache = new WeakMap<GameState["upgrades"], CachedBuyAllPlan>();

/** Fame only matters against the nodes' thresholds: count the thresholds reached. */
function getFameTier(fame: number): number {
  let tier = 0;
  for (const definition of BUY_ALL_DEFINITIONS) if (definition.requiredFame <= fame) tier += 1;
  return tier;
}

function getUnlockedGadgetProducts(state: GameState): string {
  return Object.entries(state.gadgets.products)
    .flatMap(([id, product]) => product.unlocked ? [id] : [])
    .join(",");
}

/**
 * The «Compra tutto» preview the Upgrade page shows on every tick. The funds change
 * every tick, the plan only when they cross its range or a rule input changes.
 * Keyed on the levels object, which is never modified in place.
 */
function getCachedBuyAllPlan(state: GameState): BuyAllPlan {
  const euros = state.school.euros;
  const gadgetProducts = getUnlockedGadgetProducts(state);
  const cached = buyAllPlanCache.get(state.upgrades);
  if (
    cached &&
    euros >= cached.plan.minEuros &&
    euros < cached.plan.maxEuros &&
    cached.unlocks === state.unlocks &&
    cached.schoolCount === state.network.schoolCount &&
    cached.peakActiveMembers === state.school.peakActiveMembers &&
    cached.secretUpgradeDiscoveries === state.secretUpgradeDiscoveries &&
    cached.gadgetProducts === gadgetProducts &&
    cached.fameTier === getFameTier(state.school.fame)
  ) {
    return cached.plan;
  }
  const plan = planBuyAllUpgrades(state);
  buyAllPlanCache.set(state.upgrades, {
    plan,
    unlocks: state.unlocks,
    schoolCount: state.network.schoolCount,
    peakActiveMembers: state.school.peakActiveMembers,
    secretUpgradeDiscoveries: state.secretUpgradeDiscoveries,
    gadgetProducts,
    fameTier: getFameTier(state.school.fame),
  });
  return plan;
}

export function getBuyAllPreview(state: GameState) {
  const { purchases, total, levels } = getCachedBuyAllPlan(state);
  return { count: purchases.length, total, levels };
}
