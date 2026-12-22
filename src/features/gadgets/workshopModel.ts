import {
  GADGET_DEFINITIONS, GADGET_PRODUCT_ORDER, GADGET_RARITY_RETURN_SALES,
  getGadgetRevisionCost, getGadgetWorkRequirement,
} from "../../content/gadgets";
import { GADGET_RARITIES, getNextGadgetRarity } from "../../content/gadgetRarities";
import { getGadgetRarityChanceMultiplier, getGadgetWorkCapacity } from "../../content/upgrades";
import { getGadgetProductivity, getGadgetWorkSpeed } from "../../game/gadgetEconomy";
import { getGadgetIncomeSummary } from "../../game/gadgetIncomeEstimate";
import { getGadgetMonthlyUnits } from "../../game/gadgetRevenue";
import { gadgetOrderCost, getGadgetWorkFor, isGadgetMinigameQueued } from "../../game/gadgetWork";
import {
  canRollNextGadgetRarity, getGadgetFamilyUnitsSold, getGadgetRarityUpgradeChance,
  getHighestUnlockedGadgetRarity, getUnlockedGadgetRarities, isGadgetRarityMastered,
} from "../../game/gadgetRarity";
import { getIncomingGadget, getSavedGadgetQuality, RETURNING_RARITIES } from "../../game/gadgetReturns";
import type { GadgetProductId, GadgetWorkKind, GadgetWorkOrder, GameState } from "../../game/types";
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
  const { activeWorks, products, monthlyRevenue, workQueue = [] } = gadgets;
  const totals = monthlyRevenue?.month === school.currentMonth ? monthlyRevenue.totals : undefined;
  const capacity = getGadgetWorkCapacity(state.upgrades);
  const free = capacity - activeWorks.length;
  const productivity = getGadgetProductivity(state);
  const staff = state.collaborators.filter(person => person.assignment === "gadget").length;
  const history = monthlyRevenue.recentUnits ?? [];
  const sales = {
    units: getGadgetMonthlyUnits(monthlyRevenue),
    months: history.length,
    average: history.length ? history.reduce((sum, units) => sum + units, 0) / history.length : undefined,
  };
  const rates = {
    development: getGadgetWorkSpeed(state, "development", productivity) * speed,
    revision: getGadgetWorkSpeed(state, "revision", productivity) * speed,
  };
  const duration = (kind: GadgetWorkKind, amount: number) => {
    const rate = rates[kind];
    return rate > 0 ? amount / rate : Infinity;
  };
  const benches = activeWorks.map(work => {
    const required = getGadgetWorkRequirement(work.productId, work.kind, work.rarity);
    return { work, ms: duration(work.kind, required - work.completedWorkMs) };
  });
  const earliest = free > 0 ? 0 : Math.min(...benches.map(bench => bench.ms));
  const queue = workQueue.map(order => ({
    ...order, cost: gadgetOrderCost(order),
    ms: duration(order.kind, getGadgetWorkRequirement(order.productId, order.kind, order.rarity)),
  }));
  const mustQueue = free <= 0 || queue.length > 0;
  const rows = GADGET_PRODUCT_ORDER.flatMap(id => {
    const product = products[id];
    const incoming = getIncomingGadget(state, id);
    if (!product.unlocked && !incoming) return [];
    const rarity = getHighestUnlockedGadgetRarity(product);
    const position = queue.findIndex(job => job.productId === id) + 1;
    const offer = incoming || position ? undefined : productOffer(state, id);
    const missing = (offer?.cost ?? 0) - school.euros;
    const funds = missing > 0 ? `Mancano ${Number.isInteger(missing) ? formatWholeCurrency(missing) : formatCurrency(missing)}` : undefined;
    const action = offer?.kind && {
      ...offer,
      queue: mustQueue ? { productId: id, kind: offer.kind, rarity } : undefined,
      label: !mustQueue ? offer.label : offer.kind === "development" ? "Accoda progetto" : "Accoda revisione",
      blocked: mustQueue ? "" : funds ?? "",
      ms: duration(offer.kind, getGadgetWorkRequirement(id, offer.kind, rarity)),
    };
    return [{
      id, product, rarity, incoming, action, position, status: position ? `In coda · ${position}°` : offer?.status,
      revenue: totals?.[id] ?? 0, returning: nextReturn(state, id),
      missingMastery: getUnlockedGadgetRarities(product).filter(r => !isGadgetRarityMastered(state, id, r)).length,
    }];
  });
  const leader = rows.filter(row => row.revenue > 0).sort((a, b) => b.revenue - a.revenue)[0];
  const total = rows.reduce((sum, row) => sum + row.revenue, 0);
  const income = getGadgetIncomeSummary(state);
  return { rows, leader, total, income, free, benches, productivity, staff, sales, queue, earliest, mustQueue };
}

export type Workshop = ReturnType<typeof workshopModel>;
export type GadgetRow = Workshop["rows"][number];
export type WorkAction = (id: GadgetProductId, kind: GadgetWorkKind | "remove", queue?: GadgetWorkOrder) => void;
export type EditQueue = (id: GadgetProductId, change: "first" | "remove") => void;
