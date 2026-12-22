import { describe, expect, it } from "vitest";
import { createInitialCollaboratorMastery } from "../../content/mastery";
import { createInitialState } from "../../game/initialState";
import type { Collaborator, FormId } from "../../game/types";
import { getTechnicianCourseDefinitions, getTrainingDefinitions } from "./trainingOptions";

it("distingue il percorso Istruttori da quello da allievo della stessa persona", () => {
  const state = createInitialState(1_000);
  state.school.currentMonth = 9;
  state.upgrades["project-x"] = 1;
  const person: Collaborator = {
    id: "c", contactId: "contact-c", displayName: "Istruttore", joinedAt: 1_000,
    forms: ["form-1"], instructorForms: ["form-1"], assignment: "instructor", rarity: "ultra-rare",
  };
  expect(getTrainingDefinitions(state, person, person).available.map(({ id }) => id)).toEqual(["form-2"]);
  expect(getTrainingDefinitions(state, person, person, "student-only").available.map(({ id }) => id))
    .toEqual(["course-x"]);
  person.forms.push("form-2");
  expect(getTrainingDefinitions(state, person, person).qualification.map(({ id }) => id)).toEqual(["form-2"]);
  person.instructorForms.push("form-2", "course-x");
  person.technicianForms = ["form-1"];
  expect(getTechnicianCourseDefinitions(person).map(({ id }) => id)).toEqual(["form-2"]);
});

describe("getTechnicianCourseDefinitions", () => {
  it("never offers Corso X: its Tecnico title comes from Forma 1 + Forma 2 (15/10/2026)", () => {
    const known: FormId[] = ["form-1", "course-x", "form-2"];
    const collaborator: Collaborator = {
      id: "c",
      contactId: "contact-c",
      displayName: "Istruttore",
      joinedAt: 1_000,
      forms: known,
      instructorForms: known,
      assignment: "instructor",
      mastery: createInitialCollaboratorMastery(),
      rarity: "common",
    };
    expect(getTechnicianCourseDefinitions(collaborator).map(({ id }) => id))
      .toEqual(["form-1", "form-2"]);
  });
});
