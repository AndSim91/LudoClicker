import { describe, expect, it } from "vitest";
import { createInitialState } from "./initialState";
import {
  recordGadgetMonthlyRevenue,
  resetGadgetMonthlyRevenueForMonth,
} from "./gadgetRevenue";
import { collectFees } from "./membershipFlow";
import { getGadgetIncomeSummary } from "./gadgetIncomeEstimate";
import { isValidGadgetState } from "./gadgetState";

describe("Gadget monthly revenue", () => {
  it("averages three closed months of deposits including bonuses, zeroes and no rounding drift", () => {
    const state = createInitialState(1000);
    state.unlocks.gadget = true;
    const { gadgets } = state;
    const month = state.school.currentMonth;
    gadgets.products.keychain.accepted = true;
    const products = structuredClone(gadgets.products);
    products.mug.rarities.common.totalProfit = 10.1;
    products.keychain.rarities.common.totalProfit = 20.1;
    const first = recordGadgetMonthlyRevenue(gadgets, gadgets.products, products, month, 1.05);
    const next = resetGadgetMonthlyRevenueForMonth(first, month + 1);
    expect(next.monthlyRevenue.recentIncome).toEqual([31.71]);
    const third = resetGadgetMonthlyRevenueForMonth(next, month + 2);
    third.monthlyRevenue.totals.mug = 10.29;
    state.gadgets = resetGadgetMonthlyRevenueForMonth(third, month + 3);
    state.school.currentMonth = month + 3;
    expect(getGadgetIncomeSummary(state)).toEqual({ value: 14, months: 3 });
    expect(resetGadgetMonthlyRevenueForMonth(state.gadgets, month + 4).monthlyRevenue.recentIncome).toEqual([0, 10.29, 0]);
    expect(isValidGadgetState(state.gadgets)).toBe(true);
    state.gadgets.monthlyRevenue.recentIncome = [-1];
    expect(isValidGadgetState(state.gadgets)).toBe(false);
  });

  it("counts pieces across rarities, including extra sales once, and retains three closed months including zeros", () => {
    const initial = createInitialState(1_000);
    const { gadgets } = initial;
    gadgets.products.keychain.unlocked = true;
    const products = structuredClone(gadgets.products);
    Object.assign(products.keychain.rarities.common, { unitsSold: 6, extraUnitsSold: 2, totalProfit: 30 });
    Object.assign(products.keychain.rarities.rare, { unitsSold: 4, totalProfit: 50 });
    const month = initial.school.currentMonth;
    const sold = recordGadgetMonthlyRevenue(gadgets, gadgets.products, products, month);
    expect(sold.monthlyRevenue.units).toBe(10);
    const next = resetGadgetMonthlyRevenueForMonth(sold, month + 1);
    expect(next.monthlyRevenue).toMatchObject({ units: 0, recentUnits: [10] });
    const quiet = resetGadgetMonthlyRevenueForMonth(next, month + 2);
    quiet.monthlyRevenue.units = 8;
    const third = resetGadgetMonthlyRevenueForMonth(quiet, month + 3);
    expect(third.monthlyRevenue.recentUnits).toEqual([10, 0, 8]);
    third.monthlyRevenue.units = 7;
    expect(resetGadgetMonthlyRevenueForMonth(third, month + 4).monthlyRevenue.recentUnits).toEqual([0, 8, 7]);
  });

  it("does not invent sales counts for a legacy month with existing revenue", () => {
    const { gadgets, school } = createInitialState(1_000);
    gadgets.products.keychain.unlocked = true;
    delete gadgets.monthlyRevenue.units;
    delete gadgets.monthlyRevenue.recentIncome;
    gadgets.monthlyRevenue.totals.keychain = 100;
    const products = structuredClone(gadgets.products);
    products.keychain.rarities.common.unitsSold = 3;
    products.keychain.rarities.common.totalProfit = 20;
    const result = recordGadgetMonthlyRevenue(gadgets, gadgets.products, products, school.currentMonth);
    expect(result.monthlyRevenue.units).toBeUndefined();
    expect(resetGadgetMonthlyRevenueForMonth(result, school.currentMonth + 1).monthlyRevenue.recentUnits).toBeUndefined();
    expect(resetGadgetMonthlyRevenueForMonth(result, school.currentMonth + 1).monthlyRevenue.recentIncome).toEqual([]);
  });

  it("records cumulative family revenue for the current month", () => {
    const initial = createInitialState(1_000);
    const wristband = initial.gadgets.products.wristband;
    const firstProducts = {
      ...initial.gadgets.products,
      wristband: {
        ...wristband,
        rarities: {
          ...wristband.rarities,
          common: { ...wristband.rarities.common, totalProfit: 40 },
        },
      },
    };
    const first = recordGadgetMonthlyRevenue(
      initial.gadgets,
      initial.gadgets.products,
      firstProducts,
      initial.school.currentMonth,
    );
    const secondProducts = {
      ...firstProducts,
      wristband: {
        ...firstProducts.wristband,
        rarities: {
          ...firstProducts.wristband.rarities,
          common: { ...firstProducts.wristband.rarities.common, totalProfit: 70 },
        },
      },
    };
    const second = recordGadgetMonthlyRevenue(
      first,
      firstProducts,
      secondProducts,
      initial.school.currentMonth,
    );

    expect(second.monthlyRevenue.totals.wristband).toBe(70);
  });

  it("starts a clean ranking at the monthly deadline", () => {
    const initial = createInitialState(1_000);
    const withRevenue = {
      ...initial,
      gadgets: {
        ...initial.gadgets,
        monthlyRevenue: {
          ...initial.gadgets.monthlyRevenue,
          totals: { ...initial.gadgets.monthlyRevenue.totals, mug: 500 },
        },
      },
    };

    const advanced = collectFees(withRevenue, initial.school.nextFeeAt, 1);

    expect(advanced.school.currentMonth).toBe(initial.school.currentMonth + 1);
    expect(advanced.gadgets.monthlyRevenue).toEqual(
      resetGadgetMonthlyRevenueForMonth(
        initial.gadgets,
        initial.school.currentMonth + 1,
      ).monthlyRevenue,
    );
  });
});
