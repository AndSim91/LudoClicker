import { describe, expect, it } from "vitest";
import { createInitialCollaboratorMastery } from "../content/mastery";
import { gameReducer } from "./engine";
import { createInitialState } from "./initialState";
import {
  countTeacherCoverage,
  getTeacherCourseCandidates,
  previewMaxQuickTeacherTraining,
  previewQuickTeacherTraining,
  startAllQuickTeacherTrainings,
  startQuickTeacherTraining,
} from "./quickTeacherTraining";
import type { Collaborator, Contact, FormId, GameState } from "./types";

function instructor(index: number, forms: FormId[], instructorForms: FormId[], masteryXp = 0): Collaborator {
  return {
    id: `collaborator-${index}`,
    contactId: `contact-${index}`,
    displayName: `Collaboratore ${index}`,
    joinedAt: 1_000 + index,
    forms,
    instructorForms,
    formBranchPreferences: [],
    assignment: "instructor",
    mastery: { ...createInitialCollaboratorMastery(), instructor: masteryXp },
    rarity: "ultra-rare",
  };
}

function school(collaborators: Collaborator[], styles: number[], upgrades: Partial<GameState["upgrades"]> = {}): GameState {
  const base = createInitialState(1_000);
  const contacts = styles.map((styleBase, index) => ({
    id: `contact-${index + 1}`, arenaBase: 100, styleBase, forms: [], tournamentExperience: 0,
  }) as unknown as Contact);
  return {
    ...base,
    collaborators,
    contacts,
    unlocks: { ...base.unlocks, forms: true },
    school: { ...base.school, euros: 100_000 },
    upgrades: { ...base.upgrades, "training-office": 1, ...upgrades },
  };
}

const known: FormId[] = ["form-1", "course-x", "form-2"];

describe("Ufficio formazione", () => {
  it.each([
    [false, "Impara e abilita", 13_125],
    [true, "Abilita", 9_375],
  ] as const)("ad agosto mostra il percorso F7 corretto quando la Forma è già nota %s", (learned, action, cost) => {
    const previous: FormId[] = [...known, "course-y", "form-3-long", "form-4-long", "form-5-long", "form-6"];
    const staff = instructor(1, learned ? [...previous, "form-7"] : previous, previous);
    const state = school([staff], [100], { "cost-of-service": 5 });
    state.school.currentMonth = 8;
    state.equipment.totalSwords = state.equipment.availableSwords = 3;
    expect(previewQuickTeacherTraining(state, "instructor", 5_000)).toEqual({
      formId: "form-7", action, cost, affordable: true,
    });
    const result = startQuickTeacherTraining(state, "instructor", 5_000);
    expect(state.school.euros - result.school.euros).toBe(cost);
    expect(result.collaborators[0][learned ? "instructorCourse" : "training"]?.trainingTrack)
      .toBe(learned ? "instructor" : "combined-instructor");
  });

  it.each([
    ["instructor", 2, 100_000, 0],
    ["instructor", 7, 100_000, 20],
    ["instructor", 9, 2_500, 3],
    ["technician", 2, 100_000, 0],
    ["technician", 7, 100_000, 0],
    ["technician", 9, 5_000, 0],
  ] as const)("matches individual clicks and the Max quote for %s in month %i", (kind, month, euros, swords) => {
    const teachers = Array.from({ length: 12 }, (_, i) =>
      instructor(i + 1, i % 3 ? known : ["form-1"], i % 2 ? ["form-1"] : [], i * 75));
    const base = school(teachers, teachers.map((_, i) => 100 + i), {
      "sis-accreditation": 1, "project-x": 1, "cost-of-service": 2,
    });
    const state: GameState = {
      ...base,
      equipment: { ...base.equipment, totalSwords: swords, availableSwords: swords },
      school: { ...base.school, currentMonth: month, euros },
    };
    const before = structuredClone(state);
    const estimate = previewMaxQuickTeacherTraining(state, kind, 5_000);
    expect(state).toEqual(before);
    let current = state;
    let started = 0;
    for (; started < teachers.length * 2; started++) {
      const next = startQuickTeacherTraining(current, kind, 5_000);
      if (next === current) break;
      current = next;
    }
    const batch = startAllQuickTeacherTrainings(state, kind, 5_000);
    expect(batch.state).toEqual(current);
    expect(batch.started).toBe(started);
    expect(estimate).toEqual({ started, cost: batch.cost });
  });

  it("allows a qualification after the annual student limit, without starting another student course", () => {
    const teacher = { ...instructor(1, ["form-1"], []), lastFormTrainingYear: 0, formTrainingYearCount: 1 };
    const state = school([teacher], [100]);
    const batch = startAllQuickTeacherTrainings(state, "instructor", 5_000);
    expect(batch.state.collaborators[0].instructorCourse?.formId).toBe("form-1");
    expect(batch.state.collaborators[0].training).toBeUndefined();
    expect(previewMaxQuickTeacherTraining(state, "instructor", 5_000)).toEqual({ started: 1, cost: batch.cost });
  });

  it("does nothing without the upgrade", () => {
    const state = school([instructor(1, known, ["form-1"])], [100], { "training-office": 0 });
    expect(startQuickTeacherTraining(state, "instructor", 5_000)).toBe(state);
  });

  it("qualifies the least covered Form, picking the higher Stile when Maestria ties", () => {
    const state = school([
      instructor(1, ["form-1"], ["form-1"]),
      instructor(2, known, ["form-1"], 400),
      instructor(3, known, ["form-1"], 400),
    ], [300, 100, 200]);
    const next = gameReducer(state, { type: "START_QUICK_TEACHER_TRAINING", kind: "instructor", now: 5_000 });
    expect(next.collaborators[2].instructorCourse?.formId).toBe("form-2");
    expect(next.collaborators[1].instructorCourse).toBeUndefined();
  });

  it("prefers higher Maestria over Stile", () => {
    const state = school([
      instructor(1, known, ["form-1"], 2_200),
      instructor(2, known, ["form-1"], 400),
    ], [100, 300]);
    expect(startQuickTeacherTraining(state, "instructor", 5_000).collaborators[0].instructorCourse?.formId).toBe("form-2");
  });

  it("does not pile two clicks on the same Form", () => {
    const state = school([
      instructor(1, ["form-1", "form-2"], [], 400),
      instructor(2, ["form-1", "form-2"], []),
    ], [100, 100]);
    const once = startQuickTeacherTraining(state, "instructor", 5_000);
    const twice = startQuickTeacherTraining(once, "instructor", 5_000);
    expect(once.collaborators[0].instructorCourse?.formId).toBe("form-1");
    expect(twice.collaborators[1].instructorCourse?.formId).toBe("form-2");
  });

  it("Max starts every Istruttori course the funds allow, spread over the least covered Forms", () => {
    const state = school([
      instructor(1, ["form-1", "form-2"], [], 400),
      instructor(2, ["form-1", "form-2"], []),
    ], [100, 100]);
    const batch = startAllQuickTeacherTrainings(state, "instructor", 5_000);
    // Each qualifies on a different Form and, in parallel, learns the next one (Corso Y).
    expect(batch.started).toBe(4);
    expect(batch.state.collaborators.map((c) => [c.instructorCourse?.formId, c.training?.formId]))
      .toEqual([["form-1", "course-y"], ["form-2", "course-y"]]);
    expect(batch.cost).toBeCloseTo(state.school.euros - batch.state.school.euros);
    const next = gameReducer(state, { type: "START_QUICK_TEACHER_TRAINING", kind: "instructor", max: true, now: 5_000 });
    expect(next.collaborators.map((c) => c.instructorCourse?.formId)).toEqual(["form-1", "form-2"]);
    // Only the courses the funds allow.
    const poor = { ...state, school: { ...state.school, euros: batch.cost / 2 } };
    const limited = startAllQuickTeacherTrainings(poor, "instructor", 5_000);
    expect(limited.started).toBeGreaterThan(0);
    expect(limited.started).toBeLessThan(4);
    expect(limited.state.school.euros).toBeGreaterThanOrEqual(0);
    // Nothing left: Max does nothing.
    expect(startAllQuickTeacherTrainings(batch.state, "instructor", 5_000)).toMatchObject({ started: 0, cost: 0 });
  });

  it("lets someone with only Forma 1 learn Forma 2 when Corso X is locked", () => {
    const state = school([instructor(1, ["form-1"], ["form-1"])], [100]);
    expect(startQuickTeacherTraining(state, "instructor", 5_000).collaborators[0].training?.formId).toBe("form-2");
  });

  it("propone e avvia Forma 2 dopo Forma 1 anche con Corso X attivo", () => {
    const teacher = instructor(1, ["form-1"], ["form-1"]);
    const state = school([teacher], [100], { "project-x": 1 });
    expect(getTeacherCourseCandidates(state, "form-2", "instructor")).toEqual([teacher]);
    expect(previewQuickTeacherTraining(state, "instructor", 5_000)).toMatchObject({
      formId: "form-2", action: "Impara e abilita", cost: 875,
    });
    expect(startQuickTeacherTraining(state, "instructor", 5_000).collaborators[0].training)
      .toMatchObject({ formId: "form-2", trainingTrack: "combined-instructor" });
  });

  it("previews Form and full cost, even without swords or funds", () => {
    const base = school([instructor(1, ["form-1"], ["form-1"])], [100]);
    const broke = { ...base, school: { ...base.school, euros: 0 }, equipment: { ...base.equipment, availableSwords: 0 } };
    const preview = previewQuickTeacherTraining(broke, "instructor", 5_000);
    expect(preview?.action).toBe("Impara e abilita");
    expect(preview?.formId).toBe("form-2");
    expect(preview?.cost).toBeGreaterThan(0);
    expect(preview?.affordable).toBe(false);
    expect(previewQuickTeacherTraining(base, "instructor", 5_000)?.affordable).toBe(true);
  });

  it("mostra lo stesso ripiego economico che il clic avvia quando la prima scelta costa troppo", () => {
    const base = school([instructor(1, ["form-1"], ["form-1"]), instructor(2, ["form-1"], [])], [100, 100]);
    expect(previewQuickTeacherTraining(base, "instructor", 5_000)?.formId).toBe("form-2");
    const state = { ...base, school: { ...base.school, euros: 125 } };
    expect(previewQuickTeacherTraining(state, "instructor", 5_000)).toEqual({
      formId: "form-1", action: "Abilita", cost: 125, affordable: true,
    });
    const after = startQuickTeacherTraining(state, "instructor", 5_000);
    expect(after.school.euros).toBe(0);
    expect(after.collaborators[1].instructorCourse?.formId).toBe("form-1");
  });

  it("distingue il corso da allievo dall’abilitazione se un collega può insegnare la Forma", () => {
    const state = school([
      instructor(1, ["form-1"], ["form-1"]),
      instructor(2, ["form-1", "form-2"], ["form-1", "form-2"]),
    ], [100, 100]);
    state.collaborators[1].lastFormTrainingYear = 0;
    state.collaborators[1].formTrainingYearCount = 1;
    const next = previewQuickTeacherTraining(state, "instructor", 5_000);
    expect(next).toMatchObject({ formId: "form-2", action: "Impara", affordable: true });
    const after = startQuickTeacherTraining(state, "instructor", 5_000);
    expect(after.collaborators[0].training?.trainingTrack).toBe("athlete");
    expect(next?.cost).toBeCloseTo(state.school.euros - after.school.euros);
  });

  it("counts courses running and SIS courses booked in the coverage", () => {
    const running = { ...instructor(1, ["form-1"], ["form-1"]), training: { formId: "form-2" as const, startedAt: 0, completesAt: 9 } };
    const booked = { ...instructor(2, known, ["form-1", "form-2"]), technicianCourseReservation: { formId: "form-2" as const, bookedAt: 0, eligibleMonth: 7 } };
    const certified = { ...instructor(3, known, ["form-1"]), technicianForms: ["form-1" as const] };
    const instructors = countTeacherCoverage([running, booked, certified], "instructor");
    const technicians = countTeacherCoverage([running, booked, certified], "technician");
    expect([instructors.get("form-1"), instructors.get("form-2")]).toEqual([3, 2]);
    expect([technicians.get("form-1"), technicians.get("form-2")]).toEqual([1, 1]);
  });

  it("counts each future teacher once, ignoring refreshers and athlete-only lessons", () => {
    const course = { formId: "form-1", startedAt: 0, completesAt: 9 } as const;
    const teachers: Collaborator[] = [
      { ...instructor(1, known, ["form-1"]), instructorCourse: { ...course, refresher: true } },
      { ...instructor(2, [], []), training: { ...course, trainingTrack: "athlete" } },
      { ...instructor(3, [], []), training: { ...course, trainingTrack: "combined-instructor" } },
      { ...instructor(4, known, []), instructorCourse: { ...course, trainingTrack: "instructor" } },
    ];
    expect(countTeacherCoverage(teachers, "instructor").get("form-1")).toBe(3);
    expect(countTeacherCoverage(teachers, "technician").has("form-1")).toBe(false);
  });

  it("books a SIS course on a Form without Tecnici, only with the SIS", () => {
    const state = school([
      instructor(1, known, ["form-1", "form-2"]),
      instructor(2, known, ["form-1", "form-2"], 400),
    ], [100, 100]);
    expect(startQuickTeacherTraining(state, "technician", 5_000)).toBe(state);
    const sis = { ...state, upgrades: { ...state.upgrades, "sis-accreditation": 1 } };
    const booked = startQuickTeacherTraining(sis, "technician", 5_000);
    expect(booked.collaborators[1].technicianCourseReservation?.formId).toBe("form-1");
    const again = startQuickTeacherTraining(booked, "technician", 5_000);
    expect(again.collaborators[0].technicianCourseReservation?.formId).toBe("form-2");
  });
});
