import { describe, expect, it } from "vitest";
import { createInitialState } from "../initialState";
import { migrate } from "../saveMigrations";
import { isValidGameState } from "../saveValidation";
import { GAME_CONFIG } from "../config";
import type { FormId, GameState } from "../types";

describe("teacher training save migration", () => {
  it.each([
    { titles: [], expected: "form-1" },
    { titles: ["form-1"], expected: "form-2" },
    { titles: ["form-2"], expected: "form-1" },
  ])("conserva il corso interno già pagato e lo applica a $expected con titoli $titles", ({ titles, expected }) => {
    const saved = createInitialState(1_000, "", false);
    saved.upgrades["project-x"] = 1;
    const course = {
      formId: "course-x", technicianId: "tech", startedAt: 500, completesAt: 30_000,
      trainingTrack: "instructor", trainingPhase: "instructor", includesInstructorCertification: true,
    } as const;
    saved.collaborators = [{
      id: "trainee", contactId: saved.contacts[0].id, displayName: "Allievo", joinedAt: 100,
      forms: ["form-1", "course-x", "form-2"], instructorForms: titles as FormId[],
      formBranchPreferences: [], assignment: "instructor", rarity: "ultra-rare",
      mastery: { writing: 0, events: 0, equipment: 0, instructor: 0 },
      instructorCourse: course,
    }];

    const migrated = migrate(saved) as GameState;
    expect(migrated.collaborators[0].instructorCourse).toEqual({ ...course, formId: expected });
    expect(migrated.collaborators[0].instructorForms).toEqual(titles);
    expect(migrated.school.euros).toBe(saved.school.euros);
    expect(isValidGameState(migrated)).toBe(true);
    expect((migrate(migrated) as GameState).collaborators).toEqual(migrated.collaborators);
  });

  it("adds Technician progress and classifies active legacy courses", () => {
    const legacy = JSON.parse(JSON.stringify(createInitialState(1_000)));
    legacy.version = 55;
    legacy.contacts[0].training = {
      formId: "form-1",
      startedAt: 1_000,
      completesAt: 20_000,
      status: "running",
    };
    legacy.collaborators = [{
      id: "legacy-instructor",
      contactId: legacy.contacts[1].id,
      displayName: "Legacy Instructor",
      joinedAt: 1_000,
      forms: ["form-1"],
      instructorForms: [],
      formBranchPreferences: [],
      assignment: "instructor",
      mastery: { writing: 0, events: 0, equipment: 0, instructor: 0 },
      rarity: "ultra-rare",
      training: {
        formId: "course-x",
        startedAt: 1_000,
        completesAt: 30_000,
        status: "running",
        includesInstructorCertification: true,
        instructorTrainingDurationMultiplier: 1,
      },
    }];
    legacy.legendaryCollaborators.retainedProgress["eva-parodi"] = {
      forms: ["form-1"],
      instructorForms: ["form-1"],
      joinedAt: 1_000,
    };

    const migrated = migrate(legacy) as ReturnType<typeof createInitialState>;

    expect(migrated.version).toBe(GAME_CONFIG.version);
    expect(migrated.contacts[0].training).toMatchObject({
      trainingTrack: "athlete",
      trainingPhase: "athlete",
    });
    expect(migrated.collaborators[0].technicianForms).toEqual([]);
    expect(migrated.collaborators[0].training).toMatchObject({
      trainingTrack: "athlete",
      trainingPhase: "athlete",
    });
    expect(migrated.collaborators[0].training?.includesInstructorCertification).toBeUndefined();
    expect(
      migrated.legendaryCollaborators.retainedProgress["eva-parodi"]?.technicianForms,
    ).toEqual([]);
    expect(isValidGameState(migrated)).toBe(true);
  });
});
