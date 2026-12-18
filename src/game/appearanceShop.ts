import { APPEARANCE_SHOP } from "../content/appearanceShop";
import type { AthleteAppearance } from "./athleteAppearance";
import { getSpendableEuros } from "./debt";
import { roundCurrency } from "./economy";
import { withFunds } from "./fundsHistory";
import type { GameState } from "./types";

const items = new Map(APPEARANCE_SHOP.map(item => [item.id, item]));

export function validAppearancePurchases(ids: unknown) {
  return ids === undefined || (Array.isArray(ids) && ids.length <= items.size &&
    ids.every(id => items.has(id)) && new Set(ids).size === ids.length);
}

export function buyAppearance(state: GameState, itemId: string): GameState {
  const item = items.get(itemId);
  const owned = state.appearancePurchases ?? [];
  if (!item || owned.includes(itemId) || getSpendableEuros(state) < item.price) return state;
  const label = { hair: "Capelli", tunic: "Sottotunica", blade: "Lama" }[item.field];
  return {
    ...state,
    school: withFunds(state.school, roundCurrency(state.school.euros - item.price), `${label} · ${item.name}`),
    appearancePurchases: [...owned, itemId],
  };
}

// Conserva le scelte dei vecchi salvataggi su quell'atleta, senza sbloccarle per tutti.
export function canWear(owned: readonly string[] | undefined, previous: AthleteAppearance | undefined,
  field: keyof AthleteAppearance, value: string) {
  if (previous?.[field] === value) return true;
  const item = APPEARANCE_SHOP.find(entry => entry.field === field && entry.value === value);
  return !item || !!owned?.includes(item.id);
}
