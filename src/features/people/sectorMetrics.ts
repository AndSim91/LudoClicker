import { GAME_CONFIG } from "../../game/config";
import { getAvailableSwords } from "../../game/equipment";
import { getGadgetMonthlyUnits } from "../../game/gadgetRevenue";
import type { GameState } from "../../game/types";

export function ratio(value: number, total: number) {
  return total > 0 ? value / total : 0;
}

export function emailConversion(stats: GameState["statistics"]) {
  return ratio(stats.trialsBooked, stats.emailsSent);
}

export function eventConversion(stats: GameState["statistics"]) {
  return ratio(stats.contactsAcquired, stats.demonstrationsGiven);
}

export function swordMetrics(equipment: GameState["equipment"]) {
  const available = getAvailableSwords(equipment);
  return {
    available,
    ready: ratio(available, equipment.totalSwords),
    wear: Math.min(1, ratio(equipment.wear, GAME_CONFIG.equipmentBreakLoad)),
  };
}

export function monthlyGadgetSales(state: GameState) {
  const revenue = state.gadgets.monthlyRevenue;
  if (revenue.month !== state.school.currentMonth) return { earned: 0, sold: 0 };
  return {
    earned: Object.values(revenue.totals).reduce((sum, amount) => sum + amount, 0),
    sold: getGadgetMonthlyUnits(revenue),
  };
}
