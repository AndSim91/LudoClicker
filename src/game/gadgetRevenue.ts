import { GADGET_PRODUCT_ORDER } from "../content/gadgets";
import { roundCurrency } from "./economy";
import { getGadgetFamilyProfit, getGadgetFamilyUnitsSold } from "./gadgetRarity";
import type {
  GadgetMonthlyRevenueState,
  GadgetProductId,
  GadgetProductState,
  GadgetState,
} from "./types";

export const GADGET_SALES_MONTHS = 3;

/** Older saves only recorded revenue. A month without any sales still has a known count. */
export function getGadgetMonthlyUnits(revenue: GadgetMonthlyRevenueState) {
  return revenue.units ?? (Object.values(revenue.totals).some(Boolean) ? undefined : 0);
}

function createProductRecord<T>(createValue: () => T): Record<GadgetProductId, T> {
  return Object.fromEntries(
    GADGET_PRODUCT_ORDER.map((productId) => [productId, createValue()]),
  ) as Record<GadgetProductId, T>;
}

export function createInitialGadgetMonthlyRevenueState(
  month: number,
): GadgetMonthlyRevenueState {
  return {
    month: Math.max(1, Math.floor(month)),
    totals: createProductRecord(() => 0),
    units: 0,
    recentIncome: [],
  };
}

export function resetGadgetMonthlyRevenueForMonth(
  gadgets: GadgetState,
  month: number,
): GadgetState {
  const previous = gadgets.monthlyRevenue;
  const monthlyRevenue = createInitialGadgetMonthlyRevenueState(month);
  const units = getGadgetMonthlyUnits(previous);
  if (gadgets.products.keychain.unlocked && previous.month + 1 === month && units !== undefined) {
    monthlyRevenue.recentUnits = [...(previous.recentUnits ?? []), units].slice(-GADGET_SALES_MONTHS);
  }
  // Start when the shop actually opens for sales. A quiet month thereafter counts as zero.
  if (previous.month + 1 === month && previous.recentIncome &&
      (previous.recentIncome.length || GADGET_PRODUCT_ORDER.some(id => gadgets.products[id].accepted))) {
    const received = roundCurrency(Object.values(previous.totals).reduce((sum, amount) => sum + amount, 0));
    monthlyRevenue.recentIncome = [...previous.recentIncome, received].slice(-GADGET_SALES_MONTHS);
  }
  return {
    ...gadgets,
    monthlyRevenue,
  };
}

export function recordGadgetMonthlyRevenue(
  gadgets: GadgetState,
  productsBefore: Record<GadgetProductId, GadgetProductState>,
  productsAfter: Record<GadgetProductId, GadgetProductState>,
  month: number,
  fundsMultiplier = 1,
): GadgetState {
  const currentMonthlyRevenue = gadgets.monthlyRevenue;
  const monthlyRevenue = currentMonthlyRevenue?.month === month
    ? currentMonthlyRevenue
    : createInitialGadgetMonthlyRevenueState(month);
  let changed = monthlyRevenue !== currentMonthlyRevenue;
  const totals = { ...monthlyRevenue.totals };
  let units = getGadgetMonthlyUnits(monthlyRevenue);
  // An old month with pre-bonus receipts is not a reliable sample.
  const recentIncome = monthlyRevenue.recentIncome ?? (Object.values(totals).some(Boolean) ? undefined : []);
  let base = 0;
  let credited = 0;

  for (const productId of GADGET_PRODUCT_ORDER) {
    if (productsBefore[productId] === productsAfter[productId]) continue;
    if (units !== undefined) {
      const sold = getGadgetFamilyUnitsSold(productsAfter[productId]) - getGadgetFamilyUnitsSold(productsBefore[productId]);
      if (sold > 0) {
        units += sold;
        changed = true;
      }
    }
    const delta = roundCurrency(
      getGadgetFamilyProfit(productsAfter[productId]) -
        getGadgetFamilyProfit(productsBefore[productId]),
    );
    if (delta <= 0) continue;
    changed = true;
    // Round the running total just like the single deposit, without losing cents between products.
    base = roundCurrency(base + delta);
    const next = roundCurrency(base * fundsMultiplier);
    totals[productId] = roundCurrency(totals[productId] + (next - credited));
    credited = next;
  }

  if (!changed) return gadgets;
  return {
    ...gadgets,
    monthlyRevenue: {
      ...monthlyRevenue,
      units,
      recentIncome,
      totals,
    },
  };
}
