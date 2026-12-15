import { describe, expect, it } from "vitest";
import { createInitialCollaboratorMastery } from "../content/mastery";
import { FORMS_TEACHING_TUTORIAL_SCENE_ID, TUTORIAL_SCENES } from "../content/tutorialScenes";
import { addAdminMembers } from "./adminFlow";
import { createInitialState, gameReducer } from "./engine";
import { isGameAreaUnlocked } from "./progression";
import { loadGame, saveGame } from "./save";
import { createTrainingStartPlan } from "./trainingStartPlan";
import type { Collaborator, GameState } from "./types";

const andrea: Collaborator = {
  id: "collaborator-andrea",
  contactId: "contact-andrea",
  displayName: "Andrea Simonazzi",
  joinedAt: 1_000,
  forms: [],
  instructorForms: [],
  formBranchPreferences: [],
  assignment: null,
  mastery: createInitialCollaboratorMastery(),
  rarity: "legendary",
  specialProfileId: "andrea-simonazzi",
};

function school(members: number): GameState {
  const withMembers = addAdminMembers(createInitialState(1_000, "Test"), members);
  return { ...withMembers, collaborators: [andrea], school: { ...withMembers.school, euros: 1_000 } };
}

const tick = (state: GameState) => gameReducer(state, { type: "TICK", now: 2_000 });
const scene = TUTORIAL_SCENES.find(({ id }) => id === FORMS_TEACHING_TUTORIAL_SCENE_ID)!;
const courseStep = scene.steps.find(({ id }) => id === "instructor-form-1")!;

function assignInstructor(state: GameState) {
  return gameReducer(state, {
    type: "ASSIGN_COLLABORATOR",
    collaboratorId: andrea.id,
    assignment: "instructor",
    now: 2_000,
  });
}

function startFormaOne(state: GameState) {
  return gameReducer(state, {
    type: "START_FORM_TRAINING",
    personId: andrea.id,
    formId: "form-1",
    now: 3_000,
  });
}

function withoutFreeSwords(): GameState {
  const ready = assignInstructor(tick(school(10)));
  return {
    ...ready,
    equipment: { totalSwords: 6, availableSwords: 0, damagedSwords: 2, wear: 95 },
  };
}

describe("Forme, Istruttori e Tornei a 10 iscritti (08/10/2026)", () => {
  it("opens the Forme at 10 members and Tornei only with 8 athletes with Forma 1, also in a founded school", () => {
    const nine = tick(school(9));
    expect(nine.unlocks.forms).toBe(false);

    const ten = tick(school(10));
    expect(ten.unlocks.forms).toBe(true);
    expect(isGameAreaUnlocked("tournaments", ten)).toBe(false);
    expect(isGameAreaUnlocked("tournaments", { ...ten, network: { ...ten.network, schoolCount: 1 } })).toBe(false);

    const withAthletes = (count: number) => {
      let trained = 0;
      return gameReducer({
        ...ten,
        contacts: ten.contacts.map((contact) =>
          contact.status === "enrolled" && trained++ < count ? { ...contact, forms: ["form-1"] } : contact),
      }, { type: "TICK", now: 3_000 });
    };
    // One of the ten is a collaborator (a Leggendario) without Forme: 8 trained = 7 athletes.
    expect(withAthletes(8).unlocks.tournaments).toBe(false);
    const eight = withAthletes(9);
    expect(eight.unlocks.tournaments).toBe(true);
    expect(isGameAreaUnlocked("tournaments", eight)).toBe(true);
    expect(eight.messages[0].subject).toBe("Si apre la stagione dei tornei");
  });

  it("keeps the Area Istruttore closed until the Forme open", () => {
    expect(assignInstructor(tick(school(9))).collaborators[0].assignment).toBeNull();
    expect(assignInstructor(tick(school(10))).collaborators[0].assignment).toBe("instructor");
  });

  it("gives the first Forma 1 as Istruttore for free during the tutorial, only once", () => {
    const ready = assignInstructor(tick(school(10)));

    expect(scene.canStart({ state: ready, activeView: "mail" })).toBe(true);
    const assignStep = scene.steps.find(({ id }) => id === "assign-first-instructor")!;
    expect(assignStep.kind === "objective" && assignStep.isComplete({ state: ready, activeView: "contacts" })).toBe(true);

    const free = startFormaOne(ready);
    expect(free.school.euros).toBe(ready.school.euros);
    expect(free.equipment.availableSwords).toBe(ready.equipment.availableSwords - 1);
    expect(free.collaborators[0].training?.includesInstructorCertification).toBe(true);
    expect(courseStep.kind === "objective" && courseStep.isComplete({ state: free, activeView: "contacts" })).toBe(true);

    const afterTutorial = startFormaOne({
      ...ready,
      tutorial: { ...ready.tutorial, completedSceneIds: [...ready.tutorial.completedSceneIds, FORMS_TEACHING_TUTORIAL_SCENE_ID] },
    });
    expect(afterTutorial.school.euros).toBeLessThan(ready.school.euros);
  });

  it("passes step 6 immediately with a loaned sword and never releases or wears school equipment", () => {
    const ready = withoutFreeSwords();
    const started = startFormaOne(ready);
    expect(started.collaborators[0].training).toMatchObject({
      status: "running",
      equipmentUsed: 0,
      wearPerSword: 0,
      trainingTrack: "combined-instructor",
      trainingPhase: "athlete",
    });
    expect(courseStep.kind === "objective" && courseStep.isComplete({ state: started, activeView: "contacts" })).toBe(true);
    expect(started.school.euros).toBe(ready.school.euros);
    expect(started.equipment).toEqual(ready.equipment);

    const resumed = gameReducer(started, {
      type: "FINISH_TUTORIAL_SCENE", sceneId: scene.id, skipped: false,
    });
    const instructorPhase = gameReducer({ ...resumed, randomSeed: 1 }, {
      type: "TICK", now: started.collaborators[0].training!.completesAt,
    });
    expect(instructorPhase.collaborators[0].training?.trainingPhase).toBe("instructor");
    const qualified = gameReducer({ ...instructorPhase, randomSeed: 1 }, {
      type: "TICK", now: instructorPhase.collaborators[0].training!.completesAt,
    });
    expect(qualified.collaborators[0].instructorForms).toContain("form-1");
    expect(qualified.equipment).toEqual(ready.equipment);
  });

  it("keeps a student-only course in the ordinary queue even while the scholarship is available", () => {
    const waiting = gameReducer(withoutFreeSwords(), {
      type: "START_FORM_TRAINING",
      personId: andrea.id,
      formId: "form-1",
      mode: "student-only",
      now: 3_000,
    });
    expect(waiting.collaborators[0].training?.status).toBe("waitingForEquipment");
    expect(saveGame(waiting, 3_000)).toBe(true);
    expect(loadGame(15_000).collaborators[0].training?.status).toBe("waitingForEquipment");
  });

  it.each([true, false])("keeps normal queues when the tutorial has ended (skipped: %s)", (skipped) => {
    const ended = gameReducer(withoutFreeSwords(), {
      type: "FINISH_TUTORIAL_SCENE", sceneId: scene.id, skipped,
    });
    expect(startFormaOne(ended).collaborators[0].training?.status).toBe("waitingForEquipment");
  });

  it("lends only one sword, even when two instructors start in the same pass", () => {
    const ready = withoutFreeSwords();
    const second = { ...ready.collaborators[0], id: "second", contactId: "second-contact" };
    const plan = createTrainingStartPlan({ ...ready, collaborators: [ready.collaborators[0], second] }, 3_000);
    plan.startFormTraining(andrea.id, "form-1");
    plan.startFormTraining(second.id, "form-1");
    const started = plan.commit();
    expect(started.collaborators.map((person) => person.training?.status)).toEqual(["running", "waitingForEquipment"]);
    expect(started.equipment).toEqual(ready.equipment);
  });

  it("recovers a save already stuck at step 6 before the paused game ticks", () => {
    const ready = withoutFreeSwords();
    const waiting = startFormaOne({
      ...ready,
      tutorial: { ...ready.tutorial, skippedSceneIds: [scene.id] },
    });
    expect(saveGame({ ...waiting, tutorial: ready.tutorial }, 3_000)).toBe(true);
    const loaded = loadGame(15_000);
    expect(loaded.collaborators[0].training).toMatchObject({
      status: "running", startedAt: 15_000, includesInstructorCertification: true, equipmentUsed: 0,
    });
    expect(loaded.equipment).toEqual(ready.equipment);
    expect(loaded.school.euros).toBe(ready.school.euros);
  });
});
