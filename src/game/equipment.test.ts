import { describe, expect, it } from "vitest";

import { buyOfficialSword, getEquipmentRepairStatus, getOfficialSwordPurchaseCost, maintainEquipment } from "./equipment";
import { createInitialState } from "./engine";

describe("preventivo della riparazione manuale", () => {
  it.each([
    { euros: 172.5, damaged: 0, wear: 94, swords: 0, points: 86, cost: 172, balance: 0.5 },
    { euros: 400, damaged: 2, wear: 20, swords: 1, points: 0, cost: 250, balance: 150 },
    { euros: 259.5, damaged: 1, wear: 15, swords: 1, points: 4, cost: 258, balance: 1.5 },
    { euros: 252, damaged: 1, wear: 0.2, swords: 1, points: 1, cost: 252, balance: 0 },
  ])("con $euros euro addebita esattamente i $cost previsti una sola volta", ({
    euros, damaged, wear, swords, points, cost, balance,
  }) => {
    const state = createInitialState(1_000);
    state.school.euros = euros;
    state.equipment = { totalSwords: 6, availableSwords: 6 - damaged, damagedSwords: damaged, wear };
    const full = damaged === swords && Math.ceil(wear) === points;
    expect(getEquipmentRepairStatus(state.equipment, euros)).toMatchObject({
      kind: full ? "full" : "partial", repairedSwords: swords, repairedWear: points,
      amount: cost, remainingEuros: balance,
    });
    const result = maintainEquipment(state);
    expect(result.equipment).toMatchObject({
      damagedSwords: damaged - swords, availableSwords: 6 - damaged + swords, wear: Math.max(0, wear - points),
    });
    expect(result.school.euros).toBe(balance);
    expect(result.school.fundsHistory).toMatchObject([{ amount: -cost, balance }]);
    expect(result.statistics.maintenanceCompleted).toBe(swords);
    expect(maintainEquipment(result)).toBe(result);
  });

  it("non addebita l'usura se tutte le spade sono in uso", () => {
    const state = createInitialState(1_000);
    state.equipment.availableSwords = 0;
    state.equipment.wear = 10;
    expect(getEquipmentRepairStatus(state.equipment, 100).kind).toBe("blocked");
    expect(maintainEquipment(state)).toBe(state);
  });
});

describe("official sword purchases", () => {
  it.each([
    { amount: 1, euros: 363 },
    { amount: 10, euros: 3_630 },
    { amount: 100, euros: 36_300 },
  ])("charges the exact inflated balance for x$amount", ({ amount, euros }) => {
    const initial = createInitialState(1_000);
    const inflated = {
      ...initial,
      school: { ...initial.school, euros },
      lightInflation: { ...initial.lightInflation, priceMultiplier: 1.1 },
    };

    expect(getOfficialSwordPurchaseCost(inflated, amount)).toBe(euros);

    const purchased = buyOfficialSword(inflated, amount);

    expect(purchased.equipment.totalSwords).toBe(initial.equipment.totalSwords + amount);
    expect(purchased.school.euros).toBe(0);
  });
});
