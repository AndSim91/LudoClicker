import { describe, expect, it } from "vitest";
import { createInitialCollaboratorMastery } from "../content/mastery";
import { getUpgradeEffectTotal } from "../content/upgrades";
import { createInitialState, gameReducer } from "./engine";
import { GAME_CONFIG } from "./config";
import { getGadgetProductivity } from "./gadgetEconomy";
import { EVENT_COLLABORATOR_EXPONENT, getEventCollaboratorMultiplier } from "./eventRewards";
import { hasAutomaticWriter } from "./selectors";
import { exportGame, importGame } from "./save";
import { addAssignedCollaboratorMasteryExperience } from "./stateUpdates";
import {
  getExcellenceBonus, getInstructorWorkRate, getTutoringBonus, getWorkProductivity,
} from "./sectorMastery";
import type { Collaborator, CollaboratorMasteryRole } from "./types";

function member(id: number, xp: number, assignment: CollaboratorMasteryRole = "writing"): Collaborator {
  return {
    id: String(id), contactId: "contact-" + id, displayName: "Ada " + id, joinedAt: 1_000,
    forms: [], instructorForms: [], formBranchPreferences: [], rarity: "ultra-rare", assignment,
    mastery: { ...createInitialCollaboratorMastery(), [assignment]: xp },
  };
}

function staff(...collaborators: Collaborator[]) {
  const state = createInitialState(1_000);
  return {
    ...state,
    collaborators,
    upgrades: { ...state.upgrades, "collaborator-shifts": 5, "operational-priorities": 1 },
  };
}

describe("Tutoraggio e Scuola di eccellenza", () => {
  it("riusa gli acquisti del salvataggio senza dipendere dal vecchio ordine", () => {
    const state = staff(member(1, 0), member(2, 7200));
    state.upgrades["collaborator-shifts"] = 3;
    state.collaboratorManagement.operationalPriorities.reverse();
    const restored = importGame(exportGame(state))!;
    expect(restored.upgrades["collaborator-shifts"]).toBe(3);
    expect(getTutoringBonus(restored, restored.collaborators[0])).toBeCloseTo(0.6);
    expect(getWorkProductivity(restored, restored.collaborators[0])).toBeCloseTo(1.02);
    expect(restored.upgrades["operational-priorities"]).toBe(1);
    expect(getUpgradeEffectTotal(restored.upgrades, "tutoringExperienceBonus")).toBeCloseTo(0.6);
    expect(getUpgradeEffectTotal(restored.upgrades, "productivityPerLegend")).toBe(0.02);
  });

  it("conta il grado nel settore, esclude i liberi e non somma più tutor", () => {
    const novice = member(0, 0);
    const same = member(1, 150);
    const free = { ...member(2, 7200), assignment: null };
    const other = { ...member(3, 7200), assignment: "equipment" as const };
    const initial = staff(novice, same, free, other);
    expect(getTutoringBonus(initial, novice)).toBe(0);
    expect(getExcellenceBonus(initial, novice)).toBe(0);
    expect(getTutoringBonus(initial, free)).toBe(0);
    const state = staff(novice, member(1, 300), member(2, 600), free, other);
    state.upgrades["collaborator-shifts"] = 2;
    const updated = addAssignedCollaboratorMasteryExperience(state, 10_000, 11_000);
    expect(updated.collaborators.map(person => person.mastery?.writing)).toEqual([14, 314, 610, 7200, 7200]);
    expect(updated.collaborators[4].mastery?.equipment).toBe(10);
  });

  it("somma Manuale e Tutoraggio al massimo e raggiunge Leggenda in 48 minuti", () => {
    const state = staff(member(0, 0), member(1, 7200));
    state.upgrades["shared-calendar"] = 5;
    const time = 48 * 60_000;
    const before = addAssignedCollaboratorMasteryExperience(state, time - 1000, time);
    expect(before.collaborators[0].mastery?.writing).toBe(7197.5);
    const result = addAssignedCollaboratorMasteryExperience(before, 1000, time + 1000);
    expect(result.collaborators[0].mastery?.writing).toBe(7200);
    expect(getTutoringBonus(result, result.collaborators[0])).toBe(0);
    expect(result.collaborators[1].mastery?.writing).toBe(11520);
  });

  it("interrompe e riattiva il tutoraggio ai passaggi di grado anche in un recupero unico", () => {
    const state = staff(member(0, 298), member(1, 598));
    // Primo secondo con tutor, uno alla pari, ancora due con tutor.
    const all = addAssignedCollaboratorMasteryExperience(state, 4_000, 5_000);
    expect(all.collaborators[0].mastery?.writing).toBe(305);
    const first = addAssignedCollaboratorMasteryExperience(state, 2_000, 3_000);
    expect(addAssignedCollaboratorMasteryExperience(first, 2_000, 5_000).collaborators)
      .toEqual(all.collaborators);
  });

  it("esclude se stessi e limita al 20% il bonus delle altre Leggende, di ogni rarità", () => {
    const novice = { ...member(0, 0), rarity: "legendary" as const };
    const legends = Array.from({ length: 11 }, (_, i) => member(i + 1, 7200));
    const one = staff(novice, legends[0]);
    expect(getWorkProductivity(one, novice)).toBeCloseTo(1.5 * 1.02);
    expect(getWorkProductivity(one, legends[0])).toBe(6);
    const ten = staff(novice, ...legends.slice(0, 10));
    expect(getExcellenceBonus(ten, legends[0])).toBeCloseTo(0.18);
    expect(getExcellenceBonus(ten, novice)).toBe(0.2);
    const eleven = staff(novice, ...legends);
    expect(getExcellenceBonus(eleven, novice)).toBe(0.2);
    expect(getExcellenceBonus(eleven, legends[0])).toBe(0.2);
    const locked = { ...one, upgrades: { ...one.upgrades, "operational-priorities": 0, "collaborator-shifts": 0 } };
    expect(getWorkProductivity(locked, novice)).toBe(1.5);
    expect(getTutoringBonus(locked, novice)).toBe(0);
  });

  it("aggiorna la produzione di Social e Attrezzatura quando una Leggenda cambia incarico", () => {
    const novice = member(0, 0);
    const legend = member(1, 7200);
    const state = staff(novice, legend, member(2, 0, "equipment"));
    state.emails = [];
    state.contacts = [];
    state.unlocks.social = true;
    state.school.euros = 100;
    state.equipment.wear = 10;
    const start = gameReducer(state, { type: "TICK", now: 2_000 });
    expect(start.automation.socialContentBuffer).toBeCloseTo(7.02 * GAME_CONFIG.collaboratorWritingPerSecond);
    const moved = gameReducer(start, {
      type: "ASSIGN_COLLABORATOR", collaboratorId: legend.id, assignment: "equipment", now: 2_000,
    });
    const after = gameReducer(moved, { type: "TICK", now: 3_000 });
    expect(after.automation.socialContentBuffer - start.automation.socialContentBuffer)
      .toBeCloseTo(GAME_CONFIG.collaboratorWritingPerSecond);
    expect(after.collaborators[0].mastery?.writing).toBeCloseTo(3);
    expect(getExcellenceBonus(after, after.collaborators[2])).toBe(0);
    const workshop = staff(member(3, 0, "equipment"), member(4, 7200, "equipment"));
    workshop.school.euros = 100;
    workshop.equipment.wear = 10;
    const tick = gameReducer(workshop, { type: "TICK", now: 1_100 });
    expect(tick.automation.equipmentBuffer).toBeCloseTo(7.02 * 100 / GAME_CONFIG.equipmentRepairIntervalMs);
  });

  it("applica la resa al settore reale senza trasferire lavoro a Redazione o Gadget", () => {
    const instructor = member(3, 0, "instructor");
    const state = staff(member(1, 7200, "events"), member(2, 0, "events"), instructor, member(4, 7200, "instructor"));
    expect(hasAutomaticWriter(state)).toBe(false);
    expect(getGadgetProductivity(state)).toBe(0);
    expect(getInstructorWorkRate(state, instructor)).toBeCloseTo(1.02);
    expect(getEventCollaboratorMultiplier(state)).toBeCloseTo(2.02 ** EVENT_COLLABORATOR_EXPONENT);
    const gadgets = staff(member(0, 0, "gadget"), member(1, 7200, "gadget"));
    expect(getGadgetProductivity(gadgets)).toBeCloseTo(7.02);
  });
});
