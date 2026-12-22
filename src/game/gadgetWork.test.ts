import { describe, expect, it } from "vitest";
import { getGadgetWorkRequirement } from "../content/gadgets";
import { createInitialCollaboratorMastery } from "../content/mastery";
import { getGadgetWorkSpeed } from "./gadgetEconomy";
import { openGadgetSector, processGadgets } from "./gadgetFlow";
import { getEstimatedMonthlyGadgetIncome } from "./gadgetIncomeEstimate";
import { isValidGadgetState } from "./gadgetState";
import { editGadgetQueue, queueGadgetWork, startGadgetProject, startGadgetRevision } from "./gadgetWork";
import { createInitialState } from "./initialState";
import type { GadgetWorkOrder, GameState } from "./types";

const mug: GadgetWorkOrder = { productId: "mug", kind: "development", rarity: "common" };
const wristband: GadgetWorkOrder = { productId: "wristband", kind: "development", rarity: "common" };

function busy() {
  const state = openGadgetSector(createInitialState(1000, "Genova"));
  state.school.euros = 100_000;
  state.gadgets.products.wristband.unlocked = true;
  state.gadgets.products.mug.unlocked = true;
  state.collaborators = [{
    id: "worker", contactId: "contact", displayName: "Ada", joinedAt: 1000, forms: [],
    instructorForms: [], assignment: "gadget", mastery: createInitialCollaboratorMastery(), rarity: "ultra-rare",
  }];
  return startGadgetProject(state, "keychain");
}

function finishIn(state: GameState, ms: number) {
  const work = state.gadgets.activeWorks[0];
  work.completedWorkMs = getGadgetWorkRequirement(work.productId, work.kind) - ms * getGadgetWorkSpeed(state, work.kind);
}

describe("Gadget · coda di lavoro", () => {
  it("charges once at the first free bench, even with a pending test, and uses only residual time", () => {
    const initial = busy();
    finishIn(initial, 200);
    const queued = queueGadgetWork(queueGadgetWork(initial, mug), wristband);
    expect(queued.school).toBe(initial.school);
    expect(queued.randomSeed).toBe(initial.randomSeed);
    expect(queued.gadgets.products.mug.projectPurchased).toBe(false);
    expect(queueGadgetWork(queued, mug)).toBe(queued);
    expect(queueGadgetWork(queued, { ...mug, productId: "keychain" })).toBe(queued);
    expect(isValidGadgetState(JSON.parse(JSON.stringify(queued.gadgets)))).toBe(true);
    expect(isValidGadgetState({ ...queued.gadgets, workQueue: [mug, mug] })).toBe(false);
    expect(isValidGadgetState({ ...queued.gadgets, workQueue: [null] })).toBe(false);
    const next = processGadgets(queued, 1000, 2000);
    expect(next.gadgets.minigame?.productId).toBe("keychain");
    expect(next.gadgets.activeWorks).toMatchObject([{ ...mug, completedWorkMs: 800 * getGadgetWorkSpeed(initial, "development") }]);
    expect(next.gadgets.workQueue).toEqual([wristband]);
    expect(next.school.euros).toBe(initial.school.euros - 10000);
    expect(processGadgets(next, 1000, 3000).school.euros).toBe(next.school.euros);
  });

  it("fills additional benches at full speed, keeping the income projection free of costs", () => {
    const queued = queueGadgetWork(queueGadgetWork(busy(), mug), wristband);
    queued.upgrades = { ...queued.upgrades, multitasking: 2 };
    expect(getEstimatedMonthlyGadgetIncome(queued)).toBe(0);
    const running = processGadgets(queued, 1000, 2000);
    expect(running.gadgets.activeWorks.map(work => work.productId)).toEqual(["keychain", "mug", "wristband"]);
    expect(running.gadgets.workQueue).toEqual([]);
    expect(running.school.euros).toBe(queued.school.euros - 15000);
  });

  it("waits for staff and money without skipping the head, supports priority and cancellation", () => {
    const state = queueGadgetWork(queueGadgetWork(busy(), mug), wristband);
    state.school.euros = 5000;
    finishIn(state, 100);
    const waiting = processGadgets(state, 200, 1200);
    expect(waiting.gadgets.activeWorks).toEqual([]);
    expect(waiting.gadgets.workQueue).toEqual([mug, wristband]);
    expect(startGadgetProject(waiting, "wristband")).toBe(waiting);
    const reordered = editGadgetQueue(waiting, "wristband", "first");
    const noStaff = processGadgets({ ...reordered, collaborators: [] }, 1000, 2200);
    expect(noStaff.school.euros).toBe(5000);
    expect(noStaff.gadgets.workQueue).toEqual([wristband, mug]);
    const running = processGadgets(reordered, 1000, 2200);
    expect(running.school.euros).toBe(0);
    expect(running.gadgets.activeWorks[0].productId).toBe("wristband");
    const cancelled = editGadgetQueue(running, "mug", "remove");
    expect(cancelled.gadgets.workQueue).toEqual([]);
    expect(cancelled.school).toBe(running.school);
    expect(editGadgetQueue(cancelled, "wristband", "remove")).toBe(cancelled);
  });

  it("rolls a revision only on start, never buying a higher rarity after a free return", () => {
    const state = busy();
    const product = state.gadgets.products.mug;
    Object.assign(product, { projectPurchased: true, prototypeCompleted: true, accepted: true });
    Object.assign(product.rarities.common, { quality: 70, unlocked: true });
    expect(queueGadgetWork(state, mug)).toBe(state);
    const queued = queueGadgetWork(state, { ...mug, kind: "revision" });
    expect(queued.randomSeed).toBe(state.randomSeed);
    queued.upgrades = { ...queued.upgrades, multitasking: 1 };
    const manual = startGadgetRevision({ ...state, upgrades: queued.upgrades }, "mug");
    const active = processGadgets(queued, 1, 1001);
    expect(active.randomSeed).toBe(manual.randomSeed);
    expect(active.school.euros).toBe(state.school.euros - 1000);
    product.rarities.rare.unlocked = true;
    const changed = processGadgets(queued, 1, 1001);
    expect(changed.gadgets.workQueue).toEqual([]);
    expect(changed.school.euros).toBe(state.school.euros);
    expect(changed.gadgets.activeWorks).toHaveLength(1);
  });
});
