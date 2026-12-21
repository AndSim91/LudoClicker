import {
  GADGET_DEFINITIONS, GADGET_PRODUCT_ORDER, GADGET_RARITY_RETURN_SALES,
  getGadgetRevisionCost, getGadgetWorkRequirement,
} from "../../content/gadgets";
import { GADGET_RARITIES, getNextGadgetRarity } from "../../content/gadgetRarities";
import { getGadgetRarityChanceMultiplier, getGadgetWorkCapacity } from "../../content/upgrades";
import { getShiftShare } from "../../game/collaboratorFallback";
import { getGadgetProductivity, getGadgetWorkSpeed } from "../../game/gadgetEconomy";
import { getGadgetWorkFor, isGadgetMinigameQueued } from "../../game/gadgetFlow";
import {
  canRollNextGadgetRarity, getGadgetFamilyUnitsSold, getGadgetRarityUpgradeChance,
  getHighestUnlockedGadgetRarity, getUnlockedGadgetRarities, isGadgetRarityMastered,
} from "../../game/gadgetRarity";
import { getIncomingGadget, getSavedGadgetQuality, RETURNING_RARITIES } from "../../game/gadgetReturns";
import type { GadgetProductId, GadgetWorkKind, GameState } from "../../game/types";
import { formatCurrency, formatWholeCurrency } from "../../shared/formatters";

export function workTime(ms: number) {
  if (!Number.isFinite(ms)) return "In pausa";
  const seconds = Math.max(1, Math.ceil(ms / 1000));
  const minutes = Math.floor(seconds / 60);
  if (minutes >= 60) return `${Math.floor(minutes / 60)} h ${minutes % 60} min`;
  return minutes ? `${minutes} min ${seconds % 60} s` : `${seconds} s`;
}

export function salesLeft(count: number) {
  return `${count} ${count === 1 ? "vendita" : "vendite"}`;
}

function nextReturn(state: GameState, id: GadgetProductId) {
  const product = state.gadgets.products[id];
  if (!product.accepted) return;
  const sold = getGadgetFamilyUnitsSold(product);
  for (const [index, rarity] of RETURNING_RARITIES.entries()) {
    const remaining = (index + 1) * GADGET_RARITY_RETURN_SALES - sold;
    if (remaining > 0 && !product.rarities[rarity].unlocked &&
        getSavedGadgetQuality(state.network, id, rarity) !== undefined) {
      return { remaining, rarity };
    }
  }
}

function productOffer(state: GameState, id: GadgetProductId) {
  const { gadgets } = state;
  const product = gadgets.products[id];
  const rarity = getHighestUnlockedGadgetRarity(product);
  const quality = product.rarities[rarity].quality;
  const work = getGadgetWorkFor(gadgets, id);
  if (work) return { status: work.kind === "development" ? "Progettazione in corso" : "Revisione in corso" };
  if (gadgets.minigame?.productId === id) return { status: "Collaudo pronto" };
  if (isGadgetMinigameQueued(gadgets, id)) return { status: "Collaudo in coda" };
  if (!product.projectPurchased) {
    return { kind: "development" as const, label: "Avvia progetto", cost: GADGET_DEFINITIONS[id].projectCost };
  }
  if (!product.prototypeCompleted) return { status: "Prototipo" };
  const next = canRollNextGadgetRarity(state, id, rarity) ? getNextGadgetRarity(rarity) : undefined;
  if (!next && quality >= 100) return { status: "Qualità massima" };
  return {
    kind: "revision" as const,
    cost: getGadgetRevisionCost(id, rarity),
    label: next && quality >= 100 ? `Tenta ${GADGET_RARITIES[next].label}` : "Migliora qualità",
    next,
    chance: next ? getGadgetRarityUpgradeChance(product, rarity, getGadgetRarityChanceMultiplier(state.upgrades)) : 0,
  };
}

export function workshopModel(state: GameState, speed = 1) {
  const { gadgets, school } = state;
  const { activeWorks, products, monthlyRevenue } = gadgets;
  const totals = monthlyRevenue?.month === school.currentMonth ? monthlyRevenue.totals : undefined;
  const capacity = getGadgetWorkCapacity(state.upgrades);
  const free = capacity - activeWorks.length;
  const productivity = getGadgetProductivity(state);
  // Before the first project, idle colleagues can join a shift only once a bench has work.
  const projected = getShiftShare(state) <= 0 || activeWorks.length || Object.values(products).some(product => product.accepted)
    ? productivity
    : getGadgetProductivity({
        ...state,
        gadgets: { ...gadgets, activeWorks: [{ productId: "keychain", kind: "development", rarity: "common", completedWorkMs: 0 }] },
      });
  const rates = {
    development: getGadgetWorkSpeed(state, "development", projected) * speed,
    revision: getGadgetWorkSpeed(state, "revision", projected) * speed,
  };
  const duration = (kind: GadgetWorkKind, amount: number) => {
    const rate = rates[kind];
    return rate > 0 ? amount / rate : Infinity;
  };
  const benches = activeWorks.map(work => {
    const required = getGadgetWorkRequirement(work.productId, work.kind, work.rarity);
    return { work, ms: duration(work.kind, required - work.completedWorkMs) };
  });
  const earliest = Math.min(...benches.map(bench => bench.ms));
  const busy = free > 0 ? undefined : Number.isFinite(earliest)
    ? `Primo banco libero tra circa ${workTime(earliest)}` : "Banchi occupati · lavoro in pausa";
  const rows = GADGET_PRODUCT_ORDER.flatMap(id => {
    const product = products[id];
    const incoming = getIncomingGadget(state, id);
    if (!product.unlocked && !incoming) return [];
    const rarity = getHighestUnlockedGadgetRarity(product);
    const offer = incoming ? undefined : productOffer(state, id);
    const missing = (offer?.cost ?? 0) - school.euros;
    const funds = missing > 0 ? `Mancano ${Number.isInteger(missing) ? formatWholeCurrency(missing) : formatCurrency(missing)}` : undefined;
    const blocked = [funds, busy].filter(Boolean).join(" · ");
    const action = offer?.kind && {
      ...offer, blocked, ms: duration(offer.kind, getGadgetWorkRequirement(id, offer.kind, rarity)),
    };
    return [{
      id, product, rarity, incoming, action, status: offer?.status,
      revenue: totals?.[id] ?? 0, returning: nextReturn(state, id),
      missingMastery: getUnlockedGadgetRarities(product).filter(r => !isGadgetRarityMastered(state, id, r)).length,
    }];
  });
  const leader = rows.filter(row => row.revenue > 0).sort((a, b) => b.revenue - a.revenue)[0];
  const total = rows.reduce((sum, row) => sum + row.revenue, 0);
  return { rows, leader, total, free, benches, productivity, projected };
}

export type Workshop = ReturnType<typeof workshopModel>;
export type GadgetRow = Workshop["rows"][number];
export type WorkAction = (id: GadgetProductId, kind: GadgetWorkKind) => void;
