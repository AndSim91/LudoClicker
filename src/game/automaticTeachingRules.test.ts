import { describe, expect, it, vi } from "vitest";
import { createInitialCollaboratorMastery } from "../content/mastery";
import { createInitialState } from "./initialState";
import { processAutomaticTeaching } from "./automationFlow";
import { createAutomaticInstructorSlots } from "./automaticInstructorSlots";
import { GAME_CONFIG } from "./config";
import { gameReducer } from "./engine";
import { compareInstructorTeachingPriority, selectAvailableInstructor } from "./selectors";
import { createTrainingStartPlan } from "./trainingStartPlan";
import type { Collaborator, Contact, FormId, GameState } from "./types";

function instructor(
  id: string,
  rarity: Collaborator["rarity"],
  instructorForms: FormId[] = [],
): Collaborator {
  return {
    id,
    contactId: `external-${id}`,
    displayName: id,
    joinedAt: 1_000,
    forms: [...instructorForms],
    instructorForms: [...instructorForms],
    formBranchPreferences: [],
    assignment: "instructor",
    mastery: createInitialCollaboratorMastery(),
    rarity,
  };
}

function branchStudent(
  contact: Contact,
  id: string,
  preference: "Staffa" | "Spada Lunga" = "Staffa",
): Contact {
  return {
    ...contact,
    id,
    status: "enrolled",
    forms: ["form-1", "course-x", "form-2", "course-y"],
    formBranchPreferences: [preference],
    training: undefined,
  };
}

function teachingState(): GameState {
  const initial = createInitialState(1_000);
  return {
    ...initial,
    school: {
      ...initial.school,
      activeMembers: 2,
      euros: 10_000,
      // April: from here the Corso Agonisti is open to who still has a Forma to learn.
      currentMonth: 4,
    },
    unlocks: {
      ...initial.unlocks,
      forms: true,
    },
    upgrades: {
      ...initial.upgrades,
      "technical-arena": 3,
      "agonist-course-intensity": 1,
    },
  };
}

describe("automatic teaching rules", () => {
  it("matches a fresh instructor scan across Forms, shared places and self-exclusion", () => {
    const teachers = [
      instructor("first", "rare", ["form-1"]),
      instructor("second", "common", ["form-1", "form-2"]),
      instructor("third", "rare", ["form-1", "form-2"]),
      instructor("full", "legendary", ["form-3-staff"]),
      instructor("leaving", "legendary", ["form-1"]),
    ];
    const loads = new Map([["second", 1], ["full", 3]]);
    const pending = new Set(["leaving"]);
    const slots = createAutomaticInstructorSlots(teachers, pending, loads, 3, true);
    expect(slots.freePlaces).toBe(8);
    expect(slots.hasQualified("form-3-staff", "student")).toBe(true);
    expect(slots.pick("form-3-staff", "student")).toBeUndefined();
    const requests: [FormId | undefined, string][] = [
      ["form-1", "first"], ["form-1", "student"], ["form-2", "second"],
      [undefined, "student"], ["form-1", "student"], ["form-2", "student"],
      [undefined, "student"], ["form-1", "student"], [undefined, "student"],
    ];
    for (const [form, student] of requests) {
      const expected = teachers.filter((teacher) =>
        !pending.has(teacher.id) && teacher.id !== student &&
        (loads.get(teacher.id) ?? 0) < 3 && (!form || teacher.instructorForms.includes(form))
      ).sort((a, b) => compareInstructorTeachingPriority(a, b, loads))[0];
      const selected = slots.pick(form, student);
      expect(selected).toBe(expected);
      if (selected) loads.set(selected.id, (loads.get(selected.id) ?? 0) + 1);
    }
  });

  it("reserves the only place for the first tied favorite in a large school", () => {
    const initial = teachingState();
    const size = GAME_CONFIG.materialEnrolledMembersLimit;
    const contacts = Array.from({ length: size }, (_, index): Contact => ({
      ...initial.contacts[0], id: `member-${index}`, status: "enrolled", forms: [],
      rarity: "common", favorite: index >= size - 2,
    }));
    const state: GameState = {
      ...initial,
      school: { ...initial.school, activeMembers: size * 2 },
      contacts,
      memberGroups: [{ rarity: "common", source: "event", forms: [], count: size }],
      collaborators: [instructor("teacher", "legendary", ["form-1"])],
      equipment: { ...initial.equipment, availableSwords: 0, totalSwords: 0 },
    };
    const keep = (s: GameState) => s;
    const started = processAutomaticTeaching(state, 2_000, keep, keep, createTrainingStartPlan);
    expect(started.contacts.filter((c) => c.training).map((c) => c.id)).toEqual([`member-${size - 2}`]);
    expect(started.contacts[size - 2].training).toMatchObject({
      status: "waitingForEquipment", requestedInstructorId: "teacher",
    });
    expect(started.memberGroups?.[0].count).toBe(size - 1);
    expect(processAutomaticTeaching(started, 3_000, keep, keep, createTrainingStartPlan)).toBe(started);
  });

  it("persists the automatic teaching toggle through the reducer", () => {
    const initialState = teachingState();

    const disabledState = gameReducer(initialState, {
      type: "SET_AUTOMATIC_TEACHING",
      enabled: false,
    });
    expect(disabledState.automation.autoTeachingEnabled).toBe(false);

    const enabledState = gameReducer(disabledState, {
      type: "SET_AUTOMATIC_TEACHING",
      enabled: true,
    });
    expect(enabledState.automation.autoTeachingEnabled).toBe(true);
  });

  it("does not start automatic courses while the global teaching toggle is disabled", () => {
    const initial = teachingState();
    const student = {
      ...initial.contacts[0],
      id: "paused-teaching-student",
      status: "enrolled" as const,
      forms: [] as FormId[],
      training: undefined,
    };
    const formOneInstructor = instructor("paused-teaching-instructor", "legendary", ["form-1"]);
    const state: GameState = {
      ...initial,
      contacts: [student],
      collaborators: [formOneInstructor],
      automation: { ...initial.automation, autoTeachingEnabled: false },
    };

    const processed = gameReducer(state, { type: "TICK", now: 2_000 });

    expect(processed.contacts[0].training).toBeUndefined();
    expect(processed.collaborators[0].training).toBeUndefined();
  });

  it("waits for a busy certified instructor instead of using the Agonist Course", () => {
    const initial = teachingState();
    const waiting = branchStudent(initial.contacts[0], "waiting");
    const alreadyTraining = {
      ...branchStudent(initial.contacts[1], "already-training"),
      training: {
        formId: "form-1" as const,
        startedAt: 1_000,
        completesAt: 10_000,
        status: "running" as const,
        instructorId: "certified",
      },
    };
    const certified = instructor(
      "certified",
      "ultra-rare",
      ["form-3-staff"],
    );
    const freeButUnqualified = instructor("free", "legendary");
    const state: GameState = {
      ...initial,
      contacts: [waiting, alreadyTraining],
      collaborators: [certified, freeButUnqualified],
    };

    const processed = gameReducer(state, { type: "TICK", now: 2_000 });

    expect(processed.contacts.find((contact) => contact.id === waiting.id)?.training)
      .toBeUndefined();
  });

  it("uses the Agonist Course when no assigned instructor has a compatible certificate", () => {
    const initial = teachingState();
    const student = branchStudent(initial.contacts[0], "staff-student");
    const unrelatedCertificate = instructor(
      "long-only",
      "legendary",
      ["form-3-long"],
    );
    const state: GameState = {
      ...initial,
      school: { ...initial.school, activeMembers: 1 },
      contacts: [student],
      collaborators: [unrelatedCertificate],
    };

    const processed = gameReducer(state, { type: "TICK", now: 2_000 });
    const training = processed.contacts[0].training;

    expect(training?.formId).toBe("agonist-course");
    expect(training?.instructorId).toBe(unrelatedCertificate.id);
  });

  it("keeps the Corso Agonisti for April when a Forma can still be learned this year", () => {
    const initial = teachingState();
    const student = branchStudent(initial.contacts[0], "staff-student");
    const unrelatedCertificate = instructor("long-only", "legendary", ["form-3-long"]);
    const state: GameState = {
      ...initial,
      school: { ...initial.school, activeMembers: 1, currentMonth: 3 },
      contacts: [student],
      collaborators: [unrelatedCertificate],
    };

    expect(gameReducer(state, { type: "TICK", now: 2_000 }).contacts[0].training).toBeUndefined();
  });

  it("automatically teaches a non-preferred branch at Master of none level five", () => {
    const initial = teachingState();
    const student = branchStudent(initial.contacts[0], "long-student", "Spada Lunga");
    const staffInstructor = instructor("staff-instructor", "legendary", ["form-3-staff"]);
    const state: GameState = {
      ...initial,
      school: { ...initial.school, activeMembers: 1 },
      contacts: [student],
      collaborators: [staffInstructor],
      upgrades: { ...initial.upgrades, "instructor-versatility": 5 },
    };

    const processed = gameReducer(state, { type: "TICK", now: 2_000 });

    expect(processed.contacts[0].training).toMatchObject({
      formId: "form-3-staff",
      instructorId: staffInstructor.id,
    });
  });

  it("fills automatic Forms before using remaining capacity for the Agonist Course", () => {
    const initial = teachingState();
    const favoriteAgonistCandidate = {
      ...branchStudent(initial.contacts[0], "favorite-agonist-candidate"),
      favorite: true,
    };
    const formStudent = {
      ...initial.contacts[1],
      id: "form-student",
      status: "enrolled" as const,
      forms: [] as FormId[],
      favorite: false,
      training: undefined,
    };
    const formOneInstructor = instructor("form-one-only", "legendary", ["form-1"]);
    const state: GameState = {
      ...initial,
      contacts: [favoriteAgonistCandidate, formStudent],
      collaborators: [formOneInstructor],
    };

    const processed = gameReducer(state, { type: "TICK", now: 2_000 });

    expect(processed.contacts.find((contact) => contact.id === formStudent.id)?.training)
      .toMatchObject({
        formId: "form-1",
        instructorId: formOneInstructor.id,
      });
    expect(processed.contacts.find(
      (contact) => contact.id === favoriteAgonistCandidate.id,
    )?.training).toBeUndefined();
  });

  it("uses the less advanced next Form to order equal Agonist candidates", () => {
    const initial = teachingState();
    const advanced = {
      ...branchStudent(initial.contacts[0], "advanced-agonist-candidate"),
      acquiredAt: 1_000,
      rarity: "legendary" as const,
      forms: [
        "form-1",
        "course-x",
        "form-2",
        "course-y",
        "form-3-staff",
        "form-4-staff",
      ] as FormId[],
    };
    const lessAdvanced = {
      ...branchStudent(initial.contacts[1], "less-advanced-agonist-candidate"),
      acquiredAt: 1_000,
      rarity: "legendary" as const,
    };
    const unrelatedInstructor = instructor("unrelated-instructor", "legendary", ["form-1"]);
    const state: GameState = {
      ...initial,
      contacts: [advanced, lessAdvanced],
      collaborators: [unrelatedInstructor],
    };

    const processed = gameReducer(state, { type: "TICK", now: 2_000 });

    expect(processed.contacts.find((contact) => contact.id === lessAdvanced.id)?.training)
      .toMatchObject({
        formId: "agonist-course",
        instructorId: unrelatedInstructor.id,
      });
    expect(processed.contacts.find((contact) => contact.id === advanced.id)?.training)
      .toBeUndefined();
  });

  it("uses the less versatile instructor for the Agonist Course", () => {
    const initial = teachingState();
    const student = branchStudent(initial.contacts[0], "staff-student");
    const specialist = instructor("specialist", "ultra-rare", ["form-1"]);
    const expert = instructor(
      "expert",
      "legendary",
      ["form-1", "course-x", "form-2"],
    );
    const state: GameState = {
      ...initial,
      school: { ...initial.school, activeMembers: 1 },
      contacts: [student],
      collaborators: [expert, specialist],
    };

    const processed = gameReducer(state, { type: "TICK", now: 2_000 });
    const training = processed.contacts[0].training;

    expect(training?.formId).toBe("agonist-course");
    expect(training?.instructorId).toBe(specialist.id);
  });

  it("prefers the instructor with fewer teachable Forms, even with a higher load", () => {
    const initial = teachingState();
    const specialist = instructor("specialist", "ultra-rare", ["form-1"]);
    const expert = instructor(
      "expert",
      "legendary",
      ["form-1", "course-x", "form-2"],
    );
    const loadedStudent = {
      ...initial.contacts[0],
      status: "enrolled" as const,
      training: {
        formId: "form-1" as const,
        startedAt: 1_000,
        completesAt: 10_000,
        status: "running" as const,
        instructorId: specialist.id,
      },
    };
    const state: GameState = {
      ...initial,
      contacts: [loadedStudent],
      collaborators: [expert, specialist],
      upgrades: {
        ...initial.upgrades,
        "promiscuous-instructor": 1,
      },
    };

    expect(selectAvailableInstructor(state, "form-1")?.id).toBe(specialist.id);
  });

  it("balances equal teaching coverage by load, then productivity", () => {
    const initial = teachingState();
    const weak = instructor("weak", "ultra-rare", ["form-1"]);
    const strong = instructor("strong", "legendary", ["form-1"]);
    const loadedStudent = {
      ...initial.contacts[0],
      status: "enrolled" as const,
      training: {
        formId: "form-1" as const,
        startedAt: 1_000,
        completesAt: 10_000,
        status: "running" as const,
        instructorId: strong.id,
      },
    };
    const state: GameState = {
      ...initial,
      contacts: [loadedStudent],
      collaborators: [strong, weak],
      upgrades: {
        ...initial.upgrades,
        "promiscuous-instructor": 1,
      },
    };

    expect(selectAvailableInstructor(state, "form-1")?.id).toBe(weak.id);
    expect(selectAvailableInstructor(
      { ...state, contacts: [] },
      "form-1",
    )?.id).toBe(strong.id);
  });

  it("reserves instructor capacity while students wait for equipment", () => {
    const initial = teachingState();
    const students = Array.from({ length: 8 }, (_, index) =>
      branchStudent(initial.contacts[index % initial.contacts.length], `waiting-${index}`),
    );
    const certified = instructor("certified", "legendary", ["form-3-staff"]);
    const state: GameState = {
      ...initial,
      school: { ...initial.school, activeMembers: students.length },
      contacts: students,
      collaborators: [certified],
      equipment: {
        ...initial.equipment,
        availableSwords: 0,
        damagedSwords: initial.equipment.totalSwords,
      },
      upgrades: {
        ...initial.upgrades,
        "promiscuous-instructor": 5,
      },
    };

    const firstTick = gameReducer(state, { type: "TICK", now: 2_000 });
    const secondTick = gameReducer(firstTick, { type: "TICK", now: 3_000 });
    const firstTrainings = firstTick.contacts.flatMap((contact) =>
      contact.training ? [contact.training] : [],
    );

    expect(firstTrainings).toHaveLength(6);
    expect(firstTrainings.every((training) =>
      training.status === "waitingForEquipment" &&
      training.requestedInstructorId === certified.id
    )).toBe(true);
    expect(secondTick.contacts.filter((contact) => contact.training)).toHaveLength(6);
  });

  it("skips the whole pass while every Istruttore is full", () => {
    const initial = teachingState();
    const full = instructor("full", "legendary", ["form-1"]);
    const busy = {
      ...initial.contacts[1],
      id: "busy",
      status: "enrolled" as const,
      training: {
        formId: "form-1" as const,
        startedAt: 1_000,
        completesAt: 10_000,
        status: "running" as const,
        instructorId: full.id,
      },
    };
    const waiting = { ...initial.contacts[0], id: "waiting", status: "enrolled" as const, forms: [] };
    const state: GameState = {
      ...initial,
      contacts: [waiting, busy],
      collaborators: [full],
    };
    const createPlan = vi.fn(createTrainingStartPlan);
    const keep = (current: GameState) => current;

    expect(processAutomaticTeaching(state, 2_000, keep, keep, createPlan)).toBe(state);
    expect(createPlan).not.toHaveBeenCalled();

    const freed: GameState = { ...state, contacts: [waiting, { ...busy, training: undefined }] };
    const started = processAutomaticTeaching(freed, 2_000, keep, keep, createPlan);
    expect(started.contacts.find((contact) => contact.id === "waiting")?.training?.instructorId)
      .toBe(full.id);
  });

  it("non impone il recupero di Corso X a un Istruttore, che può sceglierlo da allievo", () => {
    const initial = teachingState();
    const recovering = {
      ...instructor("recovering", "legendary", ["form-1"]),
      forms: ["form-1", "form-2"] as FormId[],
    };
    const busy = {
      ...initial.contacts[1],
      id: "busy",
      status: "enrolled" as const,
      training: {
        formId: "form-1" as const,
        startedAt: 1_000,
        completesAt: 10_000,
        status: "running" as const,
        instructorId: recovering.id,
      },
    };
    const state: GameState = {
      ...initial,
      contacts: [busy],
      collaborators: [recovering],
      upgrades: { ...initial.upgrades, "project-x": 1 },
    };
    const createPlan = vi.fn(createTrainingStartPlan);
    const keep = (current: GameState) => current;

    expect(processAutomaticTeaching(state, 2_000, keep, keep, createPlan)).toBe(state);
    expect(createPlan).not.toHaveBeenCalled();
    const action = {
      type: "START_FORM_TRAINING", personId: recovering.id, formId: "course-x", mode: "student-only", now: 2_000,
    } as const;
    const started = gameReducer(state, action);
    expect(started.collaborators[0].training).toMatchObject({ formId: "course-x", trainingTrack: "athlete" });
    expect(started.collaborators[0].instructorCourse).toBeUndefined();

    const waiting = gameReducer({
      ...state,
      equipment: { ...state.equipment, availableSwords: 0, damagedSwords: state.equipment.totalSwords },
    }, action);
    expect(waiting.collaborators[0].training).toMatchObject({
      formId: "course-x", status: "waitingForEquipment", trainingTrack: "athlete",
    });
  });

  it("reuses a known idle result across mastery-only updates and invalidates on equipment", () => {
    const initial = teachingState();
    const state: GameState = {
      ...initial,
      contacts: [{ ...initial.contacts[0], status: "lost" }],
      collaborators: [instructor("idle", "legendary", ["form-1"])],
    };
    const createPlan = vi.fn(createTrainingStartPlan);
    const startForm = (current: GameState) => current;
    const startAgonist = (current: GameState) => current;

    processAutomaticTeaching(state, 2_000, startForm, startAgonist, createPlan);
    expect(createPlan).toHaveBeenCalledTimes(1);

    const masteryOnly = {
      ...state,
      collaborators: state.collaborators.map((collaborator) => ({
        ...collaborator,
        mastery: {
          ...collaborator.mastery!,
          instructor: collaborator.mastery!.instructor + 1,
        },
      })),
    };
    processAutomaticTeaching(masteryOnly, 3_000, startForm, startAgonist, createPlan);
    expect(createPlan).toHaveBeenCalledTimes(1);

    const contactsRecreated = {
      ...masteryOnly,
      contacts: masteryOnly.contacts.map((contact) => ({ ...contact })),
    };
    processAutomaticTeaching(
      contactsRecreated,
      3_500,
      startForm,
      startAgonist,
      createPlan,
    );
    expect(createPlan).toHaveBeenCalledTimes(1);

    processAutomaticTeaching(
      { ...contactsRecreated, equipment: { ...contactsRecreated.equipment } },
      4_000,
      startForm,
      startAgonist,
      createPlan,
    );
    expect(createPlan).toHaveBeenCalledTimes(2);
  });

  it("stops Agonist Course checks when the remaining budget cannot pay one", () => {
    const initial = teachingState();
    const candidates = Array.from({ length: 100 }, (_, index) => ({
      ...branchStudent(initial.contacts[index % initial.contacts.length], `candidate-${index}`),
      acquiredAt: index,
    }));
    const state: GameState = {
      ...initial,
      school: { ...initial.school, activeMembers: candidates.length, euros: 999 },
      contacts: candidates,
      collaborators: [instructor("agonist-instructor", "legendary", ["form-1"])],
    };
    const startForm = vi.fn((current: GameState) => current);
    const startAgonist = vi.fn((current: GameState) => current);

    const processed = processAutomaticTeaching(
      state,
      2_000,
      startForm,
      startAgonist,
    );

    expect(processed).toBe(state);
    expect(startAgonist).not.toHaveBeenCalled();
  });
});

describe("Ultra Rari first during the Consiglio tappa (12/10/2026)", () => {
  function crowdedSchool(councilTappa: boolean, forms: FormId[] = []): GameState {
    const initial = teachingState();
    const template = initial.contacts[0];
    const student = (id: string, rarity: Contact["rarity"], acquiredAt: number): Contact => ({
      ...template,
      id,
      status: "enrolled",
      rarity,
      acquiredAt,
      forms: [...forms],
      favorite: false,
      training: undefined,
    });
    const legendaries = Array.from({ length: 40 }, (_, index) => student(`legendary-${index}`, "legendary", 1_000));
    return {
      ...initial,
      school: { ...initial.school, activeMembers: 41, euros: 1_000_000 },
      contacts: [...legendaries, student("ultra", "ultra-rare", 2_000)],
      collaborators: [instructor("teacher", "common", ["form-1", "form-2", "course-y"])],
      tournaments: { ...initial.tournaments, firstSchoolTournamentMonth: councilTappa ? 1 : undefined },
    };
  }
  const ultraTraining = (state: GameState) =>
    gameReducer(state, { type: "TICK", now: 2_000 }).contacts.find((contact) => contact.id === "ultra")?.training;

  it("puts the Ultra Raro ahead of everyone for Forma 1, only during the tappa", () => {
    expect(ultraTraining(crowdedSchool(false))).toBeUndefined();
    expect(ultraTraining(crowdedSchool(true))).toMatchObject({ formId: "form-1" });
    const council = crowdedSchool(true);
    expect(ultraTraining({
      ...council,
      collaboratorManagement: { ...council.collaboratorManagement, aggregateViewUnlocked: true },
    })).toBeUndefined();
  });
});
