import { describe, expect, it } from "vitest";
import { getFormTrainingYear } from "./calendar";
import { createInitialCollaboratorMastery } from "../content/mastery";
import {
  getInstructorAthleticPreparationProductivity,
} from "../content/forms";
import { createInitialState } from "./initialState";
import { gameReducer } from "./engine";
import { processInstructorAthleticPreparation } from "./automationFlow";
import { getPreparationEfficiency, getPreparationFavoriteChance } from "./athleticPreparation";
import { improveRandomAthletes } from "./collaboratorAutomationOutcomes";
import { isPrimarySectorIdle } from "./collaboratorActivity";
import { selectAthleticPreparationInstructorIds } from "./selectors";
import { getAthleticPreparationShare, getTrainingRate } from "./trainingShares";
import type { Collaborator, GameState } from "./types";

function instructor(
  id: string,
  instructorForms: Collaborator["instructorForms"] = [],
): Collaborator {
  return {
    id,
    contactId: `contact-${id}`,
    displayName: id,
    joinedAt: 1_000,
    forms: ["form-3-staff"],
    instructorForms,
    formBranchPreferences: ["Staffa"],
    assignment: "instructor",
    mastery: createInitialCollaboratorMastery(),
    rarity: "ultra-rare",
  };
}

function preparationState(upgradeLevel: number): GameState {
  const initial = createInitialState(1_000);
  return {
    ...initial,
    contacts: initial.contacts.map((contact, index) =>
      index === 0
        ? {
            ...contact,
            status: "enrolled",
            arenaBase: 10,
            styleBase: 10,
            lastAgonistCourseYear: getFormTrainingYear(initial.school.currentMonth),
          }
        : contact
    ),
    school: {
      ...initial.school,
      activeMembers: 1,
    },
    collaborators: [instructor("idle")],
    automation: {
      ...initial.automation,
      lessonBuffer: 0.995,
    },
    upgrades: {
      ...initial.upgrades,
      "agonist-course-intensity": upgradeLevel,
    },
  };
}

describe("Rendimento della preparazione atletica", () => {
  it("mantiene la resa iniziale e premia ogni rinforzo con incrementi decrescenti", () => {
    const output = (power: number) => power * getPreparationEfficiency(power);
    expect([0, 1, 25, 50].map(output)).toEqual([0, 1, 25, 50]);
    expect(output(51)).toBeGreaterThan(50);
    expect(output(51)).toBeLessThan(51);
    expect(output(200)).toBe(100);
    expect(output(800)).toBe(200);
    expect(output(300) - output(200)).toBeLessThan(output(200) - output(100));
  });

  it.each([1, 50, 200])("applica la riduzione solo a chi lavora, con %i istruttori attivi", (size) => {
    const base = preparationState(5);
    const state = {
      ...base,
      automation: { ...base.automation, lessonBuffer: 0 },
      contacts: Array.from({ length: size }, (_, i) => ({ ...base.contacts[0], id: "atleta-" + i })),
      collaborators: Array.from({ length: 220 }, (_, i) => instructor("istruttore-" + i)),
    };
    const expected = size === 200 ? 100 : size;
    const progress = (ms: number) => {
      let next: GameState = state;
      for (let elapsed = 0; elapsed < 3_000; elapsed += ms) {
        next = processInstructorAthleticPreparation(next, ms);
      }
      const earned = next.contacts.reduce((n, c) => n + c.arenaBase! + c.styleBase! - 20, 0);
      return earned + next.automation.lessonBuffer;
    };
    expect(progress(1_000)).toBeCloseTo(expected * 3 / 120, 8);
    expect(progress(250)).toBeCloseTo(expected * 3 / 120, 8);
  });

  it("riduce il peso dei preferiti quando sono pochi rispetto agli atleti idonei", () => {
    expect(getPreparationFavoriteChance(10, 0)).toBe(0);
    expect(getPreparationFavoriteChance(10, 1)).toBe(0.05);
    for (const [eligible, favorites] of [[1_197, 1], [1_197, 4], [100, 25]]) {
      const extra = getPreparationFavoriteChance(eligible, favorites);
      const ordinary = (1 - extra) / eligible;
      const favorite = ordinary + extra / favorites;
      expect(favorite).toBeGreaterThan(ordinary);
      expect(favorite).toBeLessThanOrEqual(2 * ordinary);
    }
  });
});

describe("instructor athletic preparation", () => {
  it.each([6, 7, 8, 9])("nel mese %i libera Tecnico e aspirante fino a fine corso", (currentMonth) => {
    const base = preparationState(5);
    const teacher = instructor("teacher", ["form-3-staff"]);
    teacher.technicianForms = ["form-3-staff"];
    const state: GameState = {
      ...base,
      school: { ...base.school, currentMonth, euros: 5_000, nextFeeAt: 300_000 },
      unlocks: { ...base.unlocks, forms: true },
      collaborators: [teacher, instructor("trainee")],
      contacts: ["a", "b"].map((id) => ({
        ...base.contacts[0], id, lastAgonistCourseYear: getFormTrainingYear(currentMonth),
      })),
    };
    expect(selectAthleticPreparationInstructorIds(state).size).toBe(2);
    const started = gameReducer(state, { type: "TICK", now: 1_250 });
    const course = started.collaborators[1].instructorCourse!;
    expect(course.technicianId).toBe(teacher.id);
    expect(selectAthleticPreparationInstructorIds(started).size).toBe(0);
    expect(isPrimarySectorIdle(started, teacher)).toBe(false);
    expect(started.automation.lessonBuffer).toBe(state.automation.lessonBuffer);
    expect(getTrainingRate(started, "trainee", course)).toBe(1);
    expect(course.completesAt - course.startedAt).toBe([7, 8].includes(currentMonth) ? 60_000 : 120_000);
    course.examWaived = true;
    const finished = gameReducer(started, { type: "TICK", now: course.completesAt });
    expect(finished.collaborators[1].instructorForms).toContain("form-3-staff");
    expect(selectAthleticPreparationInstructorIds(finished).size).toBe(2);
  });

  it.each(["training", "instructorCourse", "technicianCourse"] as const)(
    "durante %s assegna la preparazione a chi è libero", (slot) => {
      const state = preparationState(5);
      const busy = instructor("busy");
      busy.mastery!.instructor = 7_200;
      busy[slot] = { formId: "form-1", startedAt: 1_000, completesAt: 8_000 };
      const next = { ...state, collaborators: [busy, instructor("free")] };
      expect([...selectAthleticPreparationInstructorIds(next)]).toEqual(["free"]);
      expect(getTrainingRate(next, busy.id, busy[slot]!, slot)).toBe(1);
    });

  it("una prenotazione futura o l'attesa delle spade lasciano tempo per la preparazione", () => {
    const state = preparationState(5);
    state.collaborators[0].technicianCourseReservation = { formId: "form-3-staff", bookedAt: 1_000, eligibleMonth: 7 };
    state.collaborators[0].training = {
      formId: "form-1", status: "waitingForEquipment", startedAt: 1_000, completesAt: 1_000,
    };
    expect(getAthleticPreparationShare(state, "idle")).toBe(1);
  });

  it("uses only the most productive free instructor for a single eligible athlete", () => {
    const initial = preparationState(5);
    const expert = {
      ...instructor("expert"),
      mastery: { ...createInitialCollaboratorMastery(), instructor: 3_600 },
    };
    const others = Array.from({ length: 190 }, (_, i) => instructor(`free-${i}`));
    const state = {
      ...initial,
      collaborators: [...others, expert],
      memberGroups: [{ rarity: "common" as const, source: "event" as const, forms: [], count: 260 }],
    };
    expect([...selectAthleticPreparationInstructorIds(state)]).toEqual(["expert"]);
    expect(isPrimarySectorIdle(state, others[0])).toBe(true);
    expect(getAthleticPreparationShare(state, others[0].id)).toBe(0);
    expect(getAthleticPreparationShare(state, expert.id)).toBe(1);
    const alone = processInstructorAthleticPreparation({ ...state, collaborators: [expert] }, 1_000);
    const together = processInstructorAthleticPreparation(state, 1_000);
    expect(together.automation).toEqual(alone.automation);
    expect(together.contacts).toEqual(alone.contacts);
    expect(together.randomSeed).toBe(alone.randomSeed);
  });

  it("assigns simultaneous lessons to distinct athletes, including favorites", () => {
    const initial = preparationState(5);
    const contacts = Array.from({ length: 8 }, (_, i) => ({
      ...initial.contacts[0], id: `athlete-${i}`, favorite: i < 3,
    }));
    const state = {
      ...initial,
      contacts,
      collaborators: Array.from({ length: 15 }, (_, i) => instructor(`teacher-${i}`)),
      // Accelerate the simulation to exactly one point per teacher in one second.
      network: { ...initial.network, reputationUpgrades: { genetics: 1_190 } },
      automation: { ...initial.automation, lastImprovedAthleteId: contacts[0].id },
    };
    expect(selectAthleticPreparationInstructorIds(state).size).toBe(contacts.length);
    const result = processInstructorAthleticPreparation(state, 1_000);
    for (const contact of result.contacts) {
      expect(contact.arenaBase! + contact.styleBase!).toBe(21);
    }
    expect(result.automation.lessonBuffer).toBeCloseTo(initial.automation.lessonBuffer);
    expect(processInstructorAthleticPreparation(state, 1_000)).toEqual(result);
  });

  it("keeps all points from one instructor together, without assigning another to the same athlete", () => {
    const initial = preparationState(5);
    const contacts = ["a", "b", "c"].map((id) => ({ ...initial.contacts[0], id, favorite: true }));
    const result = improveRandomAthletes({ ...initial, contacts }, [3, 2]);
    expect(result.improvements).toBe(5);
    expect(result.state.contacts.map((c) => c.arenaBase! + c.styleBase!).sort()).toEqual([20, 22, 23]);
  });

  it("releases the place on reassignment and when summer eligibility expires", () => {
    const initial = preparationState(5);
    const august = {
      ...initial,
      school: { ...initial.school, currentMonth: 8 },
      collaborators: [instructor("first"), instructor("second")],
    };
    expect(getAthleticPreparationShare(august, "first")).toBe(1);
    expect(getAthleticPreparationShare(august, "second")).toBe(0);
    const moving: GameState = {
      ...august,
      collaboratorManagement: {
        ...august.collaboratorManagement, automaticPendingMoves: { first: "writing" },
      },
    };
    expect(getAthleticPreparationShare(moving, "first")).toBe(0);
    expect(getAthleticPreparationShare(moving, "second")).toBe(1);
    const september = { ...moving, school: { ...moving.school, currentMonth: 9 } };
    expect(getAthleticPreparationShare(september, "second")).toBe(0);
    expect(processInstructorAthleticPreparation(september, 1_000).automation.lessonBuffer).toBe(0);
  });

  it("is locked until its upgrade and then improves one random base stat", () => {
    const locked = gameReducer(preparationState(0), { type: "TICK", now: 2_000 });
    expect(locked.contacts[0].arenaBase).toBe(10);
    expect(locked.contacts[0].styleBase).toBe(10);

    const active = gameReducer(preparationState(5), { type: "TICK", now: 2_000 });
    expect((active.contacts[0].arenaBase ?? 0) + (active.contacts[0].styleBase ?? 0))
      .toBe(21);
    expect(active.collaborators[0].mastery?.instructor).toBe(1);
  });

  it("uses only instructors with no active teaching or personal training", () => {
    const state = preparationState(5);
    const busyStudent = {
      ...state.contacts[0],
      training: {
        formId: "form-1" as const,
        startedAt: 1_000,
        completesAt: 10_000,
        status: "running" as const,
        instructorId: "idle",
      },
    };
    const busy = gameReducer({
      ...state,
      contacts: [busyStudent, ...state.contacts.slice(1)],
    }, { type: "TICK", now: 2_000 });

    expect(busy.contacts[0].arenaBase).toBe(10);
    expect(busy.contacts[0].styleBase).toBe(10);
    expect(busy.collaborators[0].mastery?.instructor).toBe(1);
  });

  it.each([7, 8])(
    "slows athletic preparation to one improvement every 5 minutes in summer month %i",
    (currentMonth) => {
      const state = preparationState(5);
      const summer = gameReducer({
        ...state,
        school: { ...state.school, currentMonth },
      }, { type: "TICK", now: 2_000 });

      expect(summer.contacts[0].arenaBase).toBe(10);
      expect(summer.contacts[0].styleBase).toBe(10);
      expect(summer.automation.lessonBuffer).toBeCloseTo(0.995 + 1 / 300, 6);
    },
  );

  it("counts the instructor Mastery, not the Staffa Forms (06/10)", () => {
    const knownOnly = instructor("known");
    const certified = instructor("certified", ["form-3-staff"]);
    const master = { ...knownOnly, mastery: { ...knownOnly.mastery!, instructor: 3_600 } };

    expect(getInstructorAthleticPreparationProductivity(certified))
      .toBe(getInstructorAthleticPreparationProductivity(knownOnly));
    expect(getInstructorAthleticPreparationProductivity(master))
      .toBe(getInstructorAthleticPreparationProductivity(knownOnly) * 3);
  });

  it("keeps large preparation batches deterministic while reusing athlete pools", () => {
    const initial = preparationState(5);
    const contacts = Array.from({ length: 4 }, (_, index) => ({
      ...initial.contacts[0],
      id: `late-member-${index}`,
      firstName: "Late",
      lastName: `Member ${index}`,
      email: `late-${index}@example.invalid`,
      status: "enrolled" as const,
      favorite: index === 1,
      arenaBase: 50,
      styleBase: 50,
    }));
    const result = improveRandomAthletes({
      ...initial,
      contacts,
      randomSeed: 123_456_789,
      automation: {
        ...initial.automation,
        lastImprovedAthleteId: contacts[1].id,
      },
    }, 25);

    expect(result.improvements).toBe(25);
    expect(result.state.randomSeed).toBe(51_939_292);
    expect(result.state.automation.lastImprovedAthleteId).toBe("late-member-1");
    expect(result.state.contacts.map((contact) => [contact.arenaBase, contact.styleBase]))
      .toEqual([[52, 52], [54, 54], [55, 52], [52, 54]]);
  });

  it("can improve the same athlete repeatedly when it is the only eligible one", () => {
    const initial = preparationState(5);
    const onlyAthlete = {
      ...initial.contacts[0],
      id: "only-athlete",
      status: "enrolled" as const,
      arenaBase: 10,
      styleBase: 10,
    };
    const result = improveRandomAthletes({
      ...initial,
      contacts: [onlyAthlete],
      automation: {
        ...initial.automation,
        lastImprovedAthleteId: onlyAthlete.id,
      },
    }, 3);

    expect(result.improvements).toBe(3);
    expect(
      (result.state.contacts[0].arenaBase ?? 0) +
      (result.state.contacts[0].styleBase ?? 0),
    ).toBe(23);
  });

  it("grows only who took Arena Tecnica this school year, also in July and August", () => {
    const initial = preparationState(5);
    const year = getFormTrainingYear(initial.school.currentMonth);
    const trained = { ...initial.contacts[0], id: "trained" };
    const idle = { ...trained, id: "idle", lastAgonistCourseYear: year - 1 };
    const result = improveRandomAthletes({ ...initial, contacts: [idle, trained] }, 5);
    expect(result.state.contacts.map((contact) => contact.arenaBase! + contact.styleBase!)).toEqual([20, 25]);

    const summer = { ...initial, school: { ...initial.school, currentMonth: 19 } };
    const lastYear = { ...trained, lastAgonistCourseYear: getFormTrainingYear(19) - 1 };
    expect(improveRandomAthletes({ ...summer, contacts: [lastYear] }, 1).improvements).toBe(1);
  });
});

describe("Preparazione atletica senza bersagli (15/10/2026)", () => {
  it("is not an activity: no capacity weight, and the Istruttore counts as «fermo» for Reptile", () => {
    const state = preparationState(5);
    const noTarget: GameState = {
      ...state,
      contacts: state.contacts.map((contact) => ({ ...contact, lastAgonistCourseYear: undefined })),
    };
    expect(selectAthleticPreparationInstructorIds(state).has("idle")).toBe(true);
    expect(isPrimarySectorIdle(state, state.collaborators[0])).toBe(false);
    expect(selectAthleticPreparationInstructorIds(noTarget).size).toBe(0);
    expect(isPrimarySectorIdle(noTarget, noTarget.collaborators[0])).toBe(true);
  });

  it("in summer it goes on, so the Istruttore is not «fermo» and does not help elsewhere", () => {
    const state = preparationState(5);
    const july = state.school.currentMonth + ((7 - (state.school.currentMonth % 12) + 12) % 12);
    const summer: GameState = {
      ...state,
      school: { ...state.school, currentMonth: july },
      contacts: state.contacts.map((contact) => ({
        ...contact,
        lastAgonistCourseYear: getFormTrainingYear(july) - 1,
      })),
    };
    expect(isPrimarySectorIdle(summer, summer.collaborators[0])).toBe(false);
  });
});
