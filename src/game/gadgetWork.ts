import { GADGET_DEFINITIONS, getGadgetRevisionCost } from "../content/gadgets";
import { getNextGadgetRarity } from "../content/gadgetRarities";
import { getGadgetRarityChanceMultiplier, getGadgetWorkCapacity } from "../content/upgrades";
import { roundCurrency } from "./economy";
import { withFunds } from "./fundsHistory";
import { getGadgetProductivity } from "./gadgetEconomy";
import { canRollNextGadgetRarity, getGadgetRarityUpgradeChance, getHighestUnlockedGadgetRarity } from "./gadgetRarity";
import { getIncomingGadget } from "./gadgetReturns";
import { nextRandom } from "./random";
import type { GadgetProductId, GadgetRarity, GadgetState, GadgetWorkOrder, GadgetWorkState, GameState } from "./types";

/** Multitasking: a bench is free while fewer works run than the lab holds. */
export function hasFreeGadgetBench(state: GameState): boolean {
  return state.gadgets.activeWorks.length < getGadgetWorkCapacity(state.upgrades);
}

export function getGadgetWorkFor(
  gadgets: GadgetState,
  productId: GadgetProductId,
): GadgetWorkState | undefined {
  return gadgets.activeWorks.find((work) => work.productId === productId);
}

export function isGadgetMinigameQueued(gadgets: GadgetState, productId: GadgetProductId): boolean {
  return (gadgets.minigameQueue ?? []).some((queued) => queued.productId === productId);
}

/** When the open collaudo closes, the next one in the queue becomes the open one. */
export function promoteNextMinigame(gadgets: GadgetState): GadgetState {
  if (gadgets.minigame || !gadgets.minigameQueue?.length) return gadgets;
  const [next, ...rest] = gadgets.minigameQueue;
  return { ...gadgets, minigame: next, minigameQueue: rest };
}

export function gadgetOrderCost({ productId, kind, rarity }: GadgetWorkOrder) {
  return kind === "development" ? GADGET_DEFINITIONS[productId].projectCost : getGadgetRevisionCost(productId, rarity);
}

/** A free career return can change the highest rarity while the player waits. */
function availableOrder(state: GameState, productId: GadgetProductId, afterResult = false): GadgetWorkOrder | undefined {
  const { gadgets } = state;
  const product = gadgets.products[productId];
  if (!state.unlocks.gadget || !product?.unlocked || getGadgetWorkFor(gadgets, productId) ||
      isGadgetMinigameQueued(gadgets, productId) ||
      (gadgets.minigame?.productId === productId && !(afterResult && gadgets.minigame.status === "result"))) return;
  if (!product.projectPurchased) {
    if (getIncomingGadget(state, productId)) return;
    return { productId, kind: "development", rarity: "common" };
  }
  if (!product.prototypeCompleted) return;
  const rarity = getHighestUnlockedGadgetRarity(product);
  if (product.rarities[rarity].quality >= 100 && !canRollNextGadgetRarity(state, productId, rarity)) return;
  return { productId, kind: "revision", rarity };
}

/** This is the only point that spends funds and rolls a revision opportunity. */
function begin(state: GameState, order: GadgetWorkOrder): GameState {
  const { productId, kind, rarity } = order;
  const cost = gadgetOrderCost(order);
  const product = state.gadgets.products[productId];
  const development = kind === "development";
  let randomSeed = state.randomSeed;
  let opportunityRarity: GadgetRarity | undefined;
  if (!development && canRollNextGadgetRarity(state, productId, rarity)) {
    const [roll, nextSeed] = nextRandom(randomSeed);
    randomSeed = nextSeed;
    if (roll < getGadgetRarityUpgradeChance(product, rarity, getGadgetRarityChanceMultiplier(state.upgrades))) {
      opportunityRarity = getNextGadgetRarity(rarity);
    }
  }
  const label = development ? "Progetto" : "Revisione";
  const { products, minigame, activeWorks } = state.gadgets;
  return {
    ...state,
    randomSeed,
    school: withFunds(state.school, roundCurrency(state.school.euros - cost), "gadgets", `${label} · ${GADGET_DEFINITIONS[productId].name}`),
    gadgets: promoteNextMinigame({
      ...state.gadgets,
      products: development ? { ...products, [productId]: { ...product, projectPurchased: true } } : products,
      minigame: minigame?.productId === productId ? undefined : minigame,
      activeWorks: [...activeWorks, { productId, kind, rarity, opportunityRarity, completedWorkMs: 0 }],
    }),
  };
}

function startNow(state: GameState, id: GadgetProductId, kind: GadgetWorkOrder["kind"]) {
  const order = availableOrder(state, id, kind === "revision");
  if (order?.kind !== kind || state.gadgets.workQueue?.length || !hasFreeGadgetBench(state) ||
      state.school.euros < gadgetOrderCost(order)) return state;
  return begin(state, order);
}

export function startGadgetProject(state: GameState, id: GadgetProductId) {
  return startNow(state, id, "development");
}

export function startGadgetRevision(state: GameState, id: GadgetProductId) {
  return startNow(state, id, "revision");
}

export function queueGadgetWork(state: GameState, request: GadgetWorkOrder): GameState {
  const queue = state.gadgets.workQueue ?? [];
  if (queue.some(job => job.productId === request.productId) || (!queue.length && hasFreeGadgetBench(state))) return state;
  const order = availableOrder(state, request.productId);
  if (!order || order.kind !== request.kind || order.rarity !== request.rarity) return state;
  return { ...state, gadgets: { ...state.gadgets, workQueue: [...queue, order] } };
}

export function editGadgetQueue(state: GameState, id: GadgetProductId, change: "first" | "remove"): GameState {
  const queue = state.gadgets.workQueue;
  const item = queue?.find(job => job.productId === id);
  if (!queue || !item || (change === "first" && item === queue[0])) return state;
  const rest = queue.filter(job => job !== item);
  const workQueue = change === "remove" ? rest : [item, ...rest];
  return { ...state, gadgets: { ...state.gadgets, workQueue } };
}

export function fillGadgetBenches(state: GameState): GameState {
  let next = state;
  while (next.gadgets.workQueue?.length && hasFreeGadgetBench(next)) {
    const [item, ...rest] = next.gadgets.workQueue;
    const order = availableOrder(next, item.productId);
    // Never charge for a different product, job or rarity than the player chose.
    const valid = order && order.kind === item.kind && order.rarity === item.rarity;
    if (valid && (next.school.euros < gadgetOrderCost(order) || getGadgetProductivity(next) <= 0)) break;
    next = { ...next, gadgets: { ...next.gadgets, workQueue: rest } };
    if (valid) next = begin(next, order);
  }
  return next;
}
