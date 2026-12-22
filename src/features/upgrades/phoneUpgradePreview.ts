import { getMaxGameSpeed, getUpgradeEffectTotal, type UpgradeDefinition } from "../../content/upgrades";
import { getEmailBookingChance, getEnrollmentChance, getWritingPower } from "../../game/formulas";
import type { GameState, UpgradeId, UpgradeLevels } from "../../game/types";
import { getFlowCap, getPerfectPhraseChance } from "../../game/writingRhythm";
import { formatPercent } from "../../shared/formatters";
import { getBuyAllBenefits } from "./buyAllBenefits";

const digits = new Intl.NumberFormat("it-IT", { maximumFractionDigits: 2 });

// Ticks update the balance, but the catalogue changes only with a purchase.
// Keep the calculated text as long as this school has the same set of levels.
const catalogueCache = new WeakMap<UpgradeLevels, Map<UpgradeId, string>>();

/** A single level, at the current school, before flow and other temporary bonuses. */
export function phoneUpgradePreview(state: GameState, item: UpgradeDefinition) {
  const level = state.upgrades[item.id];
  if (level >= item.maxLevel) return "Completato";
  const upgrades = { ...state.upgrades, [item.id]: level + 1 };
  const next = { ...state, upgrades };
  const probability = (label: string, read: (s: GameState) => number) => {
    const before = formatPercent(read(state));
    const after = formatPercent(read(next));
    return before === after ? `${label} · invariata al ${before}` : `${label} · ${before} → ${after}`;
  };

  switch (item.effect) {
    case "gameSpeedLevel":
      return `Fino a ${getMaxGameSpeed(upgrades)}× · +${formatPercent(getUpgradeEffectTotal(upgrades, "fundsGainBonus"))} sui guadagni`;
    case "writingPower":
      return `${digits.format(getWritingPower(state))} → ${digits.format(getWritingPower(next))} caratteri per tocco`;
    case "creativityPoint":
      return probability("Prenotazione (comune)", getEmailBookingChance);
    case "enrollmentProgress":
      return probability("Iscrizione (comune)", getEnrollmentChance);
    case "editorialAutomationMultiplier": {
      const current = getUpgradeEffectTotal(state.upgrades, item.effect);
      const after = getUpgradeEffectTotal(upgrades, item.effect);
      return `Redazione e Social · +${formatPercent(current)} → +${formatPercent(after)}`;
    }
    case "flowMaxMultiplier":
      return `Flusso massimo ×${getFlowCap(state.upgrades)} → ×${getFlowCap(upgrades)}`;
    case "perfectPhraseChance":
      return probability("Frase perfetta", getPerfectPhraseChance);
  }

  let cache = catalogueCache.get(state.upgrades);
  if (!cache) {
    cache = new Map();
    catalogueCache.set(state.upgrades, cache);
  }
  const cached = cache.get(item.id);
  if (cached && item.category !== "network") return cached;

  const benefit = getBuyAllBenefits(state.upgrades, upgrades, state.network.schoolCount)[0];
  const text = benefit ? `${benefit.label} · ${benefit.value}` : item.levelNotes?.[level] ?? item.effectLabel;
  if (item.category !== "network") cache.set(item.id, text);
  return text;
}
