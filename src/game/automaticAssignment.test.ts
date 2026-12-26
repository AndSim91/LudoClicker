import { describe, expect, it } from "vitest";
import { createInitialCollaboratorMastery } from "../content/mastery";
import {
  getAutomaticSectorCounts,
  getCollaboratorAssignmentCounts,
  getInstructorPendingReleaseIds,
} from "./collaboratorManagement";
import { getELearningForms, startELearningInstructorCourses } from "./automaticInstructorTraining";
import { gameReducer } from "./engine";
import { createInitialState } from "./initialState";
import { loadGame, saveGame } from "./save";
import { migrateAutomaticShareLevelsState } from "./saveMigrations/automaticShareLevels";
import type { MigratableState } from "./saveMigrations/types";
import { isValidGameState } from "./saveValidation";
import { processWaitingTrainings, startFormTraining } from "./trainingFlow";
import type { Collaborator, CollaboratorAssignment, FormId, GameState } from "./types";

function collaborator(
  index: number,
  assignment: CollaboratorAssignment = null,
  extra: Partial<Collaborator> = {},
): Collaborator {
  return {
    id: `collaborator-${index}`,
    contactId: `contact-${index}`,
    displayName: `Collaboratore ${index}`,
    joinedAt: 1_000 + index,
    forms: [],
    instructorForms: [],
    formBranchPreferences: [],
    assignment,
    mastery: createInitialCollaboratorMastery(),
    rarity: "ultra-rare",
    ...extra,
  };
}

function teacher(index: number, forms: FormId[]): Collaborator {
  return collaborator(index, "instructor", { forms, instructorForms: forms });
}

function withCollaborators(collaborators: Collaborator[]): GameState {
  const initial = createInitialState(1_000);
  return { ...initial, collaborators, unlocks: { ...initial.unlocks, forms: true } };
}

function withCouncil(state: GameState): GameState {
  return { ...state, collaboratorManagement: { ...state.collaboratorManagement, aggregateViewUnlocked: true } };
}

function switchOn(state: GameState): GameState {
  return gameReducer(withCouncil(state), { type: "SET_AUTOMATIC_ASSIGNMENT", enabled: true });
}

/** On, with the bars matching the team as it is (the old start), so nobody moves. */
function switchOnKeepingTeam(state: GameState): GameState {
  const on = switchOn(state);
  const counts = getCollaboratorAssignmentCounts(on);
  const roles = Object.keys(on.collaboratorManagement.automaticShares ?? {}) as Array<keyof typeof counts>;
  const largest = Math.max(...roles.map((role) => counts[role]));
  return {
    ...on,
    collaboratorManagement: {
      ...on.collaboratorManagement,
      automaticShares: Object.fromEntries(roles.map((role) => [role, Math.round(counts[role] / largest * 100)])),
    },
  };
}

function setLevel(state: GameState, assignment: "writing" | "events" | "equipment" | "instructor", level: number) {
  return gameReducer(state, { type: "CHANGE_AUTOMATIC_SHARE", assignment, level });
}

function sectorOf(state: GameState, index: number) {
  return state.collaborators.find((entry) => entry.id === `collaborator-${index}`)?.assignment;
}

describe("Assegnazione automatica (4.7)", () => {
  it("stays off until the Consiglio delle Onde is formed", () => {
    const noCouncil = gameReducer(withCollaborators([collaborator(1), collaborator(2)]), { type: "SET_AUTOMATIC_ASSIGNMENT", enabled: true });
    expect(noCouncil.collaboratorManagement.automaticShares).toBeUndefined();
  });

  it("starts every bar at 3 (14/10/2026) and only places free collaborators", () => {
    const on = switchOn(withCollaborators([
      collaborator(1, "writing"),
      collaborator(2, "writing"),
      collaborator(3, "events"),
      collaborator(4),
      collaborator(5),
      collaborator(6),
    ]));

    expect(on.collaboratorManagement.automaticShares).toEqual({ writing: 60, events: 60, equipment: 60, instructor: 60 });
    expect(on.collaborators.slice(0, 3).map((entry) => entry.assignment)).toEqual(["writing", "writing", "events"]);
    expect(getCollaboratorAssignmentCounts(on)).toMatchObject({ writing: 2, events: 2, equipment: 1, instructor: 1 });
    expect(isValidGameState(on)).toBe(true);
  });

  it("restores the chosen levels, including zero, after saving and reloading with Auto off", () => {
    const on = switchOn(withCollaborators(Array.from({ length: 8 }, (_, index) => collaborator(index + 1))));
    const chosen = setLevel(setLevel(setLevel(on, "writing", 4), "events", 0), "instructor", 5);
    const off = gameReducer(chosen, { type: "SET_AUTOMATIC_ASSIGNMENT", enabled: false });
    expect(off.collaboratorManagement.automaticShares).toBeUndefined();
    expect(saveGame(off, 2_000)).toBe(true);

    const restored = loadGame(3_000);
    expect(restored.collaboratorManagement.automaticShares).toBeUndefined();
    const resumed = gameReducer(restored, { type: "SET_AUTOMATIC_ASSIGNMENT", enabled: true });
    expect(resumed.collaboratorManagement.automaticShares).toEqual({
      writing: 80, events: 0, equipment: 60, instructor: 100,
    });
  });

  it("remembers the latest edits on each toggle and defaults only a newly unlocked sector to 3", () => {
    const on = switchOn(withCollaborators([collaborator(1)]));
    const off = gameReducer(setLevel(on, "events", 1), { type: "SET_AUTOMATIC_ASSIGNMENT", enabled: false });
    const resumed = switchOn({ ...off, unlocks: { ...off.unlocks, gadget: true } });
    expect(resumed.collaboratorManagement.automaticShares).toMatchObject({ events: 20, gadget: 60 });

    const edited = setLevel(resumed, "events", 5);
    const manual = gameReducer(edited, { type: "SET_AUTOMATIC_ASSIGNMENT", enabled: false });
    expect(switchOn(manual).collaboratorManagement.automaticShares).toEqual(edited.collaboratorManagement.automaticShares);
  });

  it("brings a sector opened later in at 3 and moves people there (14/10/2026)", () => {
    const on = switchOn(withCollaborators([1, 2, 3, 4, 5, 6, 7, 8].map((index) => collaborator(index, "writing"))));
    const gadgetOpen = gameReducer(
      { ...on, unlocks: { ...on.unlocks, gadget: true } },
      { type: "MARK_ALL_MESSAGES_READ" },
    );
    expect(gadgetOpen.collaboratorManagement.automaticShares?.gadget).toBe(60);
    expect(getCollaboratorAssignmentCounts(gadgetOpen).gadget).toBeGreaterThan(0);
  });

  it("moves the fewest people at once, choosing who yields relatively most there", () => {
    const on = switchOnKeepingTeam(withCollaborators([
      collaborator(1, "writing"),
      collaborator(2, "writing", { mastery: { ...createInitialCollaboratorMastery(), events: 400 } }),
      collaborator(3, "writing"),
      collaborator(4, "writing"),
      collaborator(5, "events"),
      collaborator(6, "events"),
    ]));
    const moved = setLevel(on, "events", 5);

    expect(moved.collaboratorManagement.automaticShares).toMatchObject({ writing: 100, events: 100 });
    expect(getCollaboratorAssignmentCounts(moved)).toMatchObject({ writing: 3, events: 3 });
    expect(sectorOf(moved, 2)).toBe("events");
    expect(moved.collaborators.filter((entry, index) => entry.assignment !== on.collaborators[index].assignment)).toHaveLength(1);
  });

  it("brings an Istruttore with Forms from another sector and fills the gap behind them", () => {
    const on = switchOnKeepingTeam(withCollaborators([
      collaborator(1, "writing"),
      collaborator(2, "writing"),
      collaborator(3, "writing"),
      collaborator(4, "equipment", { forms: ["form-1", "form-2"], instructorForms: ["form-1", "form-2"] }),
      collaborator(5, "equipment"),
      teacher(6, ["form-1"]),
    ]));
    const moved = setLevel(on, "instructor", 5);

    expect(getCollaboratorAssignmentCounts(moved)).toMatchObject({ writing: 2, equipment: 2, instructor: 2 });
    expect(sectorOf(moved, 4)).toBe("instructor");
    expect(sectorOf(moved, 6)).toBe("instructor");
    expect(moved.collaborators.filter((entry, index) => entry.assignment !== on.collaborators[index].assignment)).toHaveLength(2);
  });

  it("lets an Istruttore who is teaching finish the lessons before changing sector", () => {
    const student = collaborator(1, "writing", {
      training: { formId: "form-1", startedAt: 1_000, completesAt: 999_999, status: "running", instructorId: "collaborator-3" },
    });
    const on = switchOnKeepingTeam(withCollaborators([
      student,
      collaborator(2, "writing"),
      teacher(3, ["form-1"]),
      teacher(4, ["form-1", "form-2"]),
    ]));
    const moved = setLevel(on, "instructor", 1);

    expect(sectorOf(moved, 3)).toBe("instructor");
    expect(moved.collaboratorManagement.automaticPendingMoves).toEqual({ "collaborator-3": "writing" });
    expect(getInstructorPendingReleaseIds(moved).has("collaborator-3")).toBe(true);
    expect(getAutomaticSectorCounts(moved)).toMatchObject({ writing: 3, instructor: 1 });
    expect(isValidGameState(moved)).toBe(true);

    const lessonsOver = gameReducer(
      { ...moved, collaborators: moved.collaborators.map((entry) => ({ ...entry, training: undefined })) },
      { type: "MARK_ALL_MESSAGES_READ" },
    );
    expect(sectorOf(lessonsOver, 3)).toBe("writing");
    expect(lessonsOver.collaboratorManagement.automaticPendingMoves).toBeUndefined();
  });

  it("places newcomers where the bars say, without moving anyone else", () => {
    const on = switchOnKeepingTeam(withCollaborators([collaborator(1, "events"), collaborator(2, "writing")]));
    const arrived = gameReducer(
      {
        ...on,
        collaborators: [
          ...on.collaborators,
          collaborator(3),
          collaborator(4, null, { mastery: { ...createInitialCollaboratorMastery(), writing: 400 } }),
        ],
      },
      { type: "MARK_ALL_MESSAGES_READ" },
    );
    expect(sectorOf(arrived, 1)).toBe("events");
    expect(sectorOf(arrived, 2)).toBe("writing");
    expect(sectorOf(arrived, 3)).toBe("events");
    expect(sectorOf(arrived, 4)).toBe("writing");
  });

  it("locks the manual controls while on and hands them back when off", () => {
    const on = switchOn(withCollaborators([collaborator(1, "writing")]));
    const refused = gameReducer(on, { type: "ASSIGN_COLLABORATOR", collaboratorId: "collaborator-1", assignment: "events", now: 2_000 });
    expect(refused.collaborators[0].assignment).toBe("writing");

    const off = gameReducer(on, { type: "SET_AUTOMATIC_ASSIGNMENT", enabled: false });
    expect(off.collaboratorManagement.automaticShares).toBeUndefined();
    const moved = gameReducer(off, { type: "ASSIGN_COLLABORATOR", collaboratorId: "collaborator-1", assignment: "events", now: 2_000 });
    expect(moved.collaborators[0].assignment).toBe("events");
  });

  it("v89 turns the old weights into bars, keeping the proportions", () => {
    const old = {
      version: 88,
      collaboratorManagement: {
        ...createInitialState(1_000).collaboratorManagement,
        automaticShares: { writing: 30, events: 20, equipment: 20, instructor: 20, gadget: 10 },
      },
    } as unknown as MigratableState;
    const migrated = migrateAutomaticShareLevelsState(old);
    expect(migrated.version).toBe(89);
    expect(migrated.collaboratorManagement?.automaticShares).toEqual({
      writing: 100, events: 67, equipment: 67, instructor: 67, gadget: 33,
    });
  });
});

describe("Istruttori in e-Learning", () => {
  function withInstructor(
    extra: Partial<Collaborator> = {},
    euros = 1_000,
    eLearning = 1,
    colleague = teacher(1, ["form-1"]),
  ): GameState {
    const base = withCollaborators([colleague, collaborator(2, "instructor", extra)]);
    return {
      ...base,
      unlocks: { ...base.unlocks, forms: true },
      school: { ...base.school, euros },
      upgrades: { ...base.upgrades, "e-learning": eLearning },
    };
  }

  it("lists the Forms of each level in path order, excluding Corso X", () => {
    expect(getELearningForms(0)).toEqual([]);
    expect(getELearningForms(1)).toEqual(["form-1"]);
    expect(getELearningForms(2)).toEqual(["form-1", "form-2"]);
    expect(getELearningForms(3)).toEqual(["form-1", "form-2", "course-y"]);
  });

  it("avvia Forma 2 in e-Learning anche se l'Istruttore non ha studiato Corso X", () => {
    const state = withInstructor({ forms: ["form-1"], instructorForms: ["form-1"] },
      1_000, 2, teacher(1, ["form-1", "form-2"]));
    state.upgrades["project-x"] = 1;
    const started = startELearningInstructorCourses(state, 5_000);
    expect(started.collaborators[1].training).toMatchObject({ formId: "form-2", eLearning: true });
  });

  it("leaves the first course to the player when the instructor is alone", () => {
    const state = withInstructor({}, 1_000, 1, collaborator(1, "writing"));
    expect(startELearningInstructorCourses(state, 2_000)).toBe(state);
    const manual = startFormTraining(state, "collaborator-2", "form-1", 2_000);
    expect(manual.collaborators[1].training?.trainingTrack).toBe("combined-instructor");
    expect(manual.collaborators[1].training?.eLearning).toBeUndefined();
  });

  it("waits for the first ordinary qualification to finish before starting e-Learning", () => {
    const first = collaborator(1, "instructor", { forms: ["form-1"] });
    const state = withInstructor({ forms: ["form-1"] }, 1_000, 1, first);
    expect(startELearningInstructorCourses(state, 1_000)).toBe(state);
    const started = startFormTraining(state, first.id, "form-1", 1_000);
    const course = started.collaborators[0].instructorCourse!;
    expect(course.eLearning).toBeUndefined();
    expect(startELearningInstructorCourses(started, 2_000)).toBe(started);

    const qualified = gameReducer({ ...started, randomSeed: 1 }, { type: "TICK", now: course.completesAt });
    expect(qualified.collaborators[0].instructorForms).toContain("form-1");
    expect(qualified.collaborators[1].instructorCourse).toMatchObject({ formId: "form-1", eLearning: true });
  });

  it("requires an active colleague with an ordinary qualification in that Form", () => {
    const qualified = teacher(1, ["form-1"]);
    const moved = withInstructor({}, 1_000, 1, { ...qualified, assignment: "writing" });
    expect(startELearningInstructorCourses(moved, 5_000)).toBe(moved);
    const online = withInstructor({}, 1_000, 1, { ...qualified, eLearningInstructorForms: ["form-1"] });
    expect(startELearningInstructorCourses(online, 5_000)).toBe(online);
  });

  it("allows learn and qualify in summer when a colleague already teaches Forma 1", () => {
    const state = withInstructor();
    const started = startELearningInstructorCourses({ ...state, school: { ...state.school, currentMonth: 7 } }, 5_000);
    const training = started.collaborators[1].training;
    expect(training).toMatchObject({ formId: "form-1", includesInstructorCertification: true, eLearning: true });
    expect(started.school.euros).toBeLessThan(1_000);
  });

  it("only qualifies them when they already know Forma 1", () => {
    const started = startELearningInstructorCourses(withInstructor({ forms: ["form-1"] }), 5_000);
    expect(started.collaborators[1].instructorCourse).toMatchObject({ formId: "form-1", trainingTrack: "instructor", eLearning: true });
  });

  it("waits without funds and starts as soon as the money is there", () => {
    const broke = withInstructor({}, 0);
    expect(startELearningInstructorCourses(broke, 5_000).collaborators[1].training).toBeUndefined();
    const paid = { ...broke, school: { ...broke.school, euros: 1_000 } };
    expect(startELearningInstructorCourses(paid, 5_000).collaborators[1].training?.formId).toBe("form-1");
  });

  it("stops at the last Form of its level and does nothing without the upgrade", () => {
    const teaching = withInstructor({ forms: ["form-1"], instructorForms: ["form-1"] });
    expect(startELearningInstructorCourses(teaching, 5_000)).toBe(teaching);
    const none = withInstructor({}, 1_000, 0);
    expect(startELearningInstructorCourses(none, 5_000)).toBe(none);
  });

  it("stops with the «Insegnamento automatico» switch off (15/10/2026)", () => {
    const state = withInstructor();
    const off = { ...state, automation: { ...state.automation, autoTeachingEnabled: false } };
    expect(startELearningInstructorCourses(off, 5_000)).toBe(off);
  });

  it.each([2, 3])("requires a separate qualification for the new Form at level %i", (level) => {
    const previous = getELearningForms(level - 1);
    const trainee = { forms: previous, instructorForms: previous };
    const blocked = withInstructor(trainee, 5_000, level, teacher(1, previous));
    expect(startELearningInstructorCourses(blocked, 5_000)).toBe(blocked);

    const forms = getELearningForms(level);
    const state = withInstructor(trainee, 5_000, level, teacher(1, forms));
    expect(state.collaboratorManagement.automaticShares).toBeFalsy();
    expect(startELearningInstructorCourses(state, 5_000).collaborators[1].training)
      .toMatchObject({ formId: forms.at(-1), eLearning: true });
  });

  it("checks the qualification again before spending money on a queued course", () => {
    const state = withInstructor();
    const queued = startELearningInstructorCourses({
      ...state, equipment: { ...state.equipment, availableSwords: 0 },
    }, 5_000);
    expect(queued.collaborators[1].training).toMatchObject({ status: "waitingForEquipment", eLearning: true });
    const ready = { ...queued, equipment: state.equipment };
    const alone = processWaitingTrainings({ ...ready, collaborators: [queued.collaborators[1]] }, 6_000);
    expect(alone.collaborators[0].training).toBeUndefined();
    expect(alone.school.euros).toBe(state.school.euros);
    expect(processWaitingTrainings(ready, 6_000).collaborators[1].training)
      .toMatchObject({ status: "running", eLearning: true });
  });

  it("runs in the game loop with a qualified colleague", () => {
    const state = withInstructor();
    const ticked = gameReducer(state, { type: "TICK", now: state.lastSavedAt + 2_000 });
    expect(ticked.collaborators[1].training).toMatchObject({ formId: "form-1", eLearning: true });
  });
});
