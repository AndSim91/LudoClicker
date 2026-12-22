import { describe, expect, it } from "vitest";
import { getVisibleForms, needsCourseXRecovery } from "../../content/forms";
import { createInitialCollaboratorMastery } from "../../content/mastery";
import { getFormStatBonuses } from "../athleteStats";
import { GAME_CONFIG } from "../config";
import { createInitialState } from "../initialState";
import { migrate } from "../saveMigrations";
import { isValidGameState } from "../saveValidation";

describe("Project X save migration", () => {
  it("riconosce X una volta sola a chi ha già il titolo, anche fuori dal settore Istruttori", () => {
    const saved = createInitialState(1_000, "", false);
    saved.collaborators = [{
      id: "c", contactId: "member", displayName: "Tecnico", joinedAt: 100,
      forms: ["form-1", "form-2", "course-y"],
      instructorForms: ["form-1", "form-2", "course-x"],
      technicianForms: ["form-1", "form-2", "course-x"],
      assignment: null, rarity: "ultra-rare", formBranchPreferences: [],
      mastery: createInitialCollaboratorMastery(), formTrainingYearCount: 1,
    }];
    const migrated = migrate(saved) as typeof saved;
    const { forms } = migrated.collaborators[0];
    expect(forms).toEqual(["form-1", "course-x", "form-2", "course-y"]);
    expect(getVisibleForms(forms, false)).toEqual(saved.collaborators[0].forms);
    expect(getFormStatBonuses(forms, false)).toEqual({ arena: 0.25, style: 0.25 });
    expect(getFormStatBonuses(forms, true)).toEqual({ arena: 0.35, style: 0.35 });
    expect(needsCourseXRecovery(forms)).toBe(false);
    expect(migrated.collaborators[0].formTrainingYearCount).toBe(1);
    expect(isValidGameState(migrated)).toBe(true);
    expect((migrate(migrated) as typeof saved).collaborators).toEqual(migrated.collaborators);
  });

  it("locks Project X while preserving existing Course X progress", () => {
    const legacy = JSON.parse(JSON.stringify(createInitialState(1_000)));
    legacy.version = 59;
    delete legacy.upgrades["project-x"];
    legacy.contacts[0].forms = ["form-1", "course-x", "form-2"];
    legacy.legendaryCollaborators.retainedProgress["eva-parodi"] = {
      forms: ["form-1", "course-x", "form-2"],
      instructorForms: ["course-x"],
      technicianForms: ["course-x"],
      joinedAt: 1_000,
    };

    const migrated = migrate(legacy) as ReturnType<typeof createInitialState>;

    expect(migrated.version).toBe(GAME_CONFIG.version);
    expect(migrated.upgrades["project-x"]).toBe(0);
    expect(migrated.contacts[0].forms).toEqual(["form-1", "course-x", "form-2"]);
    expect(migrated.legendaryCollaborators.retainedProgress["eva-parodi"])
      .toMatchObject({
        forms: ["form-1", "course-x", "form-2"],
        instructorForms: ["course-x"],
        technicianForms: ["course-x"],
      });
    expect(isValidGameState(migrated)).toBe(true);
  });
});
