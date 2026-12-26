import { APPEARANCE_SHOP, type AppearanceItem } from "../content/appearanceShop";
import type { AthleteAppearance } from "./athleteAppearance";
import { getCalendarMonth } from "./calendar";
import { getSpendableEuros } from "./debt";
import { roundCurrency } from "./economy";
import { withFunds } from "./fundsHistory";
import type { GameState } from "./types";

const items = new Map(APPEARANCE_SHOP.map(item => [item.id, item]));
// I salvataggi precedenti possono contenere il vecchio acquisto di Lunghi, ora gratuito.
const validIds = new Set([...items.keys(), "hair:long"]);

export function validAppearancePurchases(ids: unknown) {
  return ids === undefined || (Array.isArray(ids) && ids.length <= validIds.size &&
    ids.every(id => validIds.has(id)) && new Set(ids).size === ids.length);
}

export function getAppearancePrice(item: AppearanceItem, currentMonth: number): number {
  return item.id === "blade:rainbow" && getCalendarMonth(currentMonth) === 6 ? item.price / 2 : item.price;
}

export function buyAppearance(state: GameState, itemId: string): GameState {
  const item = items.get(itemId);
  const owned = state.appearancePurchases ?? [];
  if (!item || owned.includes(itemId)) return state;
  const price = getAppearancePrice(item, state.school.currentMonth);
  if (getSpendableEuros(state) < price) return state;
  const label = { hair: "Capelli", tunic: "Sottotunica", blade: "Lama", hilt: "Elsa" }[item.field];
  return {
    ...state,
    school: withFunds(state.school, roundCurrency(state.school.euros - price), "appearance", `${label} · ${item.name}`),
    appearancePurchases: [...owned, itemId],
  };
}

export function unlockedItem(owned: readonly string[] | undefined, field: keyof AthleteAppearance, value: string) {
  const item = APPEARANCE_SHOP.find(entry => entry.field === field && entry.value === value);
  return !item || !!owned?.includes(item.id);
}
