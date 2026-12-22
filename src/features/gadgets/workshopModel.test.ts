import { describe, expect, it } from "vitest";
import { createInitialCollaboratorMastery } from "../../content/mastery";
import { getGadgetWorkRequirement } from "../../content/gadgets";
import { getGadgetWorkDurationMs } from "../../game/gadgetEconomy";
import { openGadgetSector, startGadgetProject } from "../../game/gadgetFlow";
import { createInitialState } from "../../game/initialState";
import { workshopModel } from "./workshopModel";

function staffed() {
  const state = openGadgetSector(createInitialState(1000, "Genova"));
  state.school.euros = 100_000;
  state.collaborators = [{
    id: "worker", contactId: "contact", displayName: "Ada", joinedAt: 1000, forms: [],
    instructorForms: [], assignment: "gadget", mastery: createInitialCollaboratorMastery(), rarity: "ultra-rare",
  }];
  return state;
}

describe("Gadget · tempi dei banchi", () => {
  it("uses the first free bench at the current speed with no split across jobs", () => {
    const state = staffed();
    state.upgrades = { ...state.upgrades, multitasking: 1, "gadget-revision-lab": 3 };
    state.gadgets.products.mug.unlocked = true;
    const required = getGadgetWorkRequirement("wristband", "revision");
    state.gadgets.activeWorks = [
      { productId: "tshirt", kind: "development", rarity: "common", completedWorkMs: 0 },
      { productId: "wristband", kind: "revision", rarity: "common", completedWorkMs: required - 15000 },
    ];
    const model = workshopModel(state, 2);
    expect(model.free).toBe(0);
    const remaining = getGadgetWorkDurationMs(state, "wristband", "revision") * (15000 / required) / 2;
    expect(model.benches[1].ms).toBeCloseTo(remaining);
    expect(model.earliest).toBeCloseTo(remaining);
    expect(model.rows.at(-1)?.action?.queue).toEqual({ productId: "mug", kind: "development", rarity: "common" });
    expect(workshopModel(state, 0).earliest).toBe(Infinity);
    state.upgrades = { ...state.upgrades, multitasking: 2 };
    expect(workshopModel(state).rows.at(-1)?.action?.queue).toBeUndefined();
    expect(workshopModel(state).rows.at(-1)?.action?.blocked).toBe("");
  });

  it("keeps the first bench paused without assigned staff, including on an old save", () => {
    const state = staffed();
    state.collaborators[0].assignment = "events";
    state.upgrades = { ...state.upgrades, "collaborator-shifts": 5 };
    state.collaboratorManagement.operationalPriorities = ["gadget", "writing", "events", "equipment", "instructor"];
    const model = workshopModel(state);
    expect(model.productivity).toBe(0);
    expect(model.rows[0].action?.ms).toBe(Infinity);
    expect(state.gadgets.activeWorks).toHaveLength(0);
    const paid = startGadgetProject(state, "keychain");
    expect(model.rows[0].action?.ms).toBe(getGadgetWorkDurationMs(paid, "keychain", "development"));
  });
});
