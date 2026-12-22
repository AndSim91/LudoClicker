import { GAME_CONFIG } from "./config";
import { roundCurrency } from "./economy";
import {
  getGadgetAudience,
  getGadgetMonthlyAttemptCapacity,
} from "./gadgetEconomy";
import { processGadgets } from "./gadgetFlow";
import { getBusinessMultiplier } from "./reputation";
import type { GameState } from "./types";

interface GadgetIncomeEstimateCache {
  products: GameState["gadgets"]["products"];
  upgrades: GameState["upgrades"];
  audience: number;
  monthlyAttemptCapacity: number;
  business: number;
  crossSellRemainder: number;
  crossSellCursor: number;
  value: number;
}

let gadgetIncomeEstimateCache: GadgetIncomeEstimateCache | undefined;

/** One monthly figure for Gadget, the staff dashboard and the school income breakdown. */
export function getGadgetIncomeSummary(state: GameState) {
  if (!state.unlocks.gadget) return { value: 0, months: 0 };
  const revenue = state.gadgets.monthlyRevenue;
  const history = revenue?.month === state.school.currentMonth ? revenue.recentIncome : undefined;
  if (history?.length) {
    const value = roundCurrency(history.reduce((sum, amount) => sum + amount, 0) / history.length);
    return { value, months: history.length };
  }
  return { value: getEstimatedMonthlyGadgetIncome(state), months: 0 };
}

/** Only used until a complete month of receipts is available. */
export function getEstimatedMonthlyGadgetIncome(state: GameState): number {
  if (!state.unlocks.gadget) return 0;
  const audience = getGadgetAudience(state);
  const monthlyAttemptCapacity = getGadgetMonthlyAttemptCapacity(state);
  const business = getBusinessMultiplier(state);
  if (!monthlyAttemptCapacity || !Object.values(state.gadgets.products).some(product => product.accepted)) return 0;
  if (
    gadgetIncomeEstimateCache?.products === state.gadgets.products &&
    gadgetIncomeEstimateCache.upgrades === state.upgrades &&
    gadgetIncomeEstimateCache.audience === audience &&
    gadgetIncomeEstimateCache.monthlyAttemptCapacity === monthlyAttemptCapacity &&
    gadgetIncomeEstimateCache.business === business &&
    gadgetIncomeEstimateCache.crossSellRemainder === state.gadgets.crossSellRemainder &&
    gadgetIncomeEstimateCache.crossSellCursor === state.gadgets.crossSellCursor
  ) return gadgetIncomeEstimateCache.value;

  // Project today's catalog only. No pending purchases or future tests.
  let projectedState: GameState = {
    ...state,
    gadgets: { ...state.gadgets, activeWorks: [], workQueue: undefined },
  };
  let elapsedMs = 0;
  while (elapsedMs < GAME_CONFIG.gameMonthMs) {
    const stepMs = Math.min(
      GAME_CONFIG.gameTickMs,
      GAME_CONFIG.gameMonthMs - elapsedMs,
    );
    elapsedMs += stepMs;
    projectedState = processGadgets(projectedState, stepMs, elapsedMs);
  }

  const value = roundCurrency(projectedState.school.euros - state.school.euros);
  gadgetIncomeEstimateCache = {
    products: state.gadgets.products,
    upgrades: state.upgrades,
    audience,
    monthlyAttemptCapacity,
    business,
    crossSellRemainder: state.gadgets.crossSellRemainder,
    crossSellCursor: state.gadgets.crossSellCursor,
    value,
  };
  return value;
}
