import { afterEach, describe, expect, it } from "vitest";
import { addAdminMembers } from "./adminFlow";
import { processAutomaticEquipmentRepair, processAutomaticTeaching } from "./automationFlow";
import { maintainEquipment } from "./equipment";
import { cancelAcquisitionEvent, startAcquisitionEvent } from "./eventFlow";
import { FUNDS_HISTORY_LIMIT, withFunds, withMonthlyIncome } from "./fundsHistory";
import { createInitialState } from "./initialState";
import { collectFees } from "./membershipFlow";
import { exportGame, importGame, loadGame, saveGame } from "./save";
import { startAgonistCourse, startFormTraining } from "./trainingFlow";
import { createTrainingStartPlan } from "./trainingStartPlan";
import { createInitialCollaboratorMastery } from "../content/mastery";
import type { GameState } from "./types";

describe("school funds history", () => {
  afterEach(() => localStorage.clear());

  it("explains the two 187.50 charges separately from a simultaneous 50 euro event", () => {
    const base = addAdminMembers(createInitialState(1_000), 20);
    const ready: GameState = {
      ...base,
      school: { ...base.school, euros: 527 },
      contacts: base.contacts.map((c) => ({ ...c, forms: ["form-1"] })),
      collaborators: [{
        id: "teacher", contactId: "teacher-contact", displayName: "Andrea", assignment: "instructor",
        joinedAt: 1_000, forms: ["form-1", "form-2"], instructorForms: ["form-1", "form-2"],
        rarity: "legendary", mastery: createInitialCollaboratorMastery(),
      }],
      upgrades: { ...base.upgrades, "promiscuous-instructor": 1 },
    };
    const kata = startAcquisitionEvent(ready, "kata-sea-waves", 1_000);
    const taught = processAutomaticTeaching(kata, 1_000, startFormTraining, startAgonistCourse, createTrainingStartPlan);
    expect(taught.school.fundsHistory).toMatchObject([
      { month: 1, label: expect.stringContaining("Kata"), amount: -50, balance: 477 },
      { label: expect.stringContaining("Forma 2"), amount: -187.5, balance: 289.5, automatic: true },
      { label: expect.stringContaining("Forma 2"), amount: -187.5, balance: 102, automatic: true },
    ]);
    const cancelled = cancelAcquisitionEvent(taught, kata.acquisitionEvents[0].id);
    expect(cancelled.school.fundsMonths).toEqual([{
      month: 1, expenses: { events: 50, course: 375 }, income: { refunds: 50 }, automaticExpenses: 375,
    }]);
    expect(cancelled.school.fundsHistory?.at(-1)).toMatchObject({ amount: 50, balance: 152 });
    expect(cancelAcquisitionEvent(cancelled, kata.acquisitionEvents[0].id)).toBe(cancelled);
    expect(ready.school.fundsHistory).toBeUndefined();
  });

  it("records actual partial repairs and distinguishes automated sword repairs from lessons", () => {
    const state = createInitialState(1_000);
    state.equipment = { ...state.equipment, damagedSwords: 2, availableSwords: 4 };
    state.school.euros = 400;
    const partial = maintainEquipment(state);
    expect(partial.school.fundsHistory).toEqual([
      { month: 1, label: "Riparazione · 1 spada", amount: -250, balance: 150 },
    ]);
    expect(maintainEquipment(partial)).toBe(partial);
    state.automation.equipmentBuffer = 150;
    const automatic = processAutomaticEquipmentRepair(state);
    expect(automatic.school.fundsHistory).toEqual([
      { month: 1, label: "Riparazione · 1 spada", amount: -187.5, balance: 212.5, automatic: true },
    ]);
    expect(processAutomaticEquipmentRepair(automatic)).toBe(automatic);
  });

  it("books receipts in the month they close and reconciles fractional cents", () => {
    const base = createInitialState(1_000);
    base.school.activeMembers = base.school.peakActiveMembers = 2;
    const next = collectFees(base, base.school.nextFeeAt, 1);
    expect(next.school.currentMonth).toBe(2);
    expect(next.school.fundsHistory).toEqual([
      { month: 1, label: "Quote degli iscritti", amount: 80, balance: 80 },
    ]);
    const split = withMonthlyIncome(next.school, 10.01, { fees: 5.005, social: 5.005 });
    expect(split.fundsHistory?.map((row) => row.amount)).toEqual([80, 5.01, 5]);
    expect(split.fundsHistory?.at(-1)?.balance).toBe(split.euros);
    expect(split.fundsMonths).toMatchObject([
      { month: 1, income: { fees: 80 } },
      { month: 2, income: { fees: 5.01, social: 5 } },
    ]);
  });

  it("preserves the ledger of an older school across compressed saves and month changes", () => {
    const state = createInitialState(1_000, "Preside");
    state.school = { ...state.school, currentMonth: 40, euros: 2476.50 };
    for (let i = 0; i < 311; i++) {
      state.school = withFunds(state.school, state.school.euros + 1, "prizes", "Premio");
      if (i === 10 || i === 299 || i === 310) {
        expect(saveGame(state, 1_000)).toBe(true);
        const loaded = loadGame(1_000);
        expect(loaded.school.fundsHistory).toEqual(state.school.fundsHistory);
        expect(loaded.school.fundsHistory).toHaveLength(Math.min(i + 1, FUNDS_HISTORY_LIMIT));
        state.school = { ...loaded.school, currentMonth: loaded.school.currentMonth + 1 };
      }
    }
    expect(state.school.fundsHistory?.[0].balance).toBe(2488.50);
  });

  it("keeps a bounded history through save import and starts old games at their own balance", () => {
    const legacy = createInitialState(1_000);
    legacy.school.euros = 300;
    const restored = importGame(exportGame(legacy))!;
    expect(restored.school.fundsHistory).toBeUndefined();
    let school = restored.school;
    for (let i = 0; i <= FUNDS_HISTORY_LIMIT; i++) school = withFunds(school, school.euros + 1, "prizes", "Premio");
    expect(school.fundsHistory).toHaveLength(FUNDS_HISTORY_LIMIT);
    expect(school.fundsHistory?.[0].balance).toBe(302);
    const saved = importGame(exportGame({ ...restored, school }));
    expect(saved?.school.fundsHistory).toEqual(school.fundsHistory);
    expect(saved?.school.fundsMonths).toMatchObject([{ income: { prizes: FUNDS_HISTORY_LIMIT + 1 } }]);
    expect(importGame(JSON.stringify({ ...restored, school: { ...school, fundsHistory: [null] } }))).toBeNull();
  });
});
