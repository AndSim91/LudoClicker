import { describe, expect, it } from "vitest";
import { createInitialCollaboratorMastery } from "../../content/mastery";
import { createInitialState } from "../../game/initialState";
import { lessonRoster } from "./lessonRoster";
import type { Collaborator } from "../../game/types";
import {
  getAggregateInstructorProgress,
  getAvailableInstructorCourseCount,
  getAvailableInstructorCourses,
  getInstructorCoverageForms,
  getInstructorTeachingEntries,
  getTechnicianCourseEntries,
} from "./instructorGroupPresentation";

function instructor(id: string, instructorForms: Collaborator["instructorForms"]): Collaborator {
  return {
    id,
    contactId: `contact-${id}`,
    displayName: `Istruttore ${id}`,
    joinedAt: 1_000,
    forms: [...instructorForms],
    instructorForms,
    assignment: "instructor",
    mastery: createInitialCollaboratorMastery(),
    rarity: "ultra-rare",
  };
}

describe("instructor group presentation", () => {
  it("segue il contatto anche quando è un collaboratore in formazione come atleta", () => {
    const state = createInitialState(1_000);
    const pupil = instructor("a", ["form-1", "form-2", "course-y", "form-3-long"]);
    const trainer = instructor("b", []);
    const course = { startedAt: 1_000, completesAt: 3_000, instructorId: "teacher" };
    trainer.training = { ...course, formId: "form-1", trainingPhase: "instructor" };
    pupil.training = { ...course, formId: "form-3-staff", trainingPhase: "athlete" };
    pupil.formBranchPreferences = ["Spada Lunga"];
    const contacts = [
      { ...state.contacts[0], id: pupil.contactId, secretLegendaryId: "marco-palena" as const },
      { ...state.contacts[1], id: "c", rarity: "legendary" as const, forms: [], training: { ...course, formId: "form-1" as const } },
    ];
    const collaborators = [trainer, pupil];
    const entries = getInstructorTeachingEntries({ contacts, collaborators });
    expect(lessonRoster(entries, contacts, collaborators, 8)).toMatchObject([
      { id: "c", form: 1, uniform: "novice", rarity: "legendary" },
      { id: pupil.contactId, form: 3, branch: "Staffa", rarity: "secret-legendary", uniform: "#ef4545" },
    ]);
  });

  it("deduplicates certified Forms following the canonical course order", () => {
    expect(getInstructorCoverageForms([
      instructor("uno", ["form-2", "form-1"]),
      instructor("due", ["form-1", "course-x"]),
    ])).toEqual(["form-1", "course-x", "form-2"]);
  });

  it("counts the instructor courses still available across the assigned group", () => {
    const first = instructor("uno", ["form-1"]);
    first.forms = ["form-1", "course-x", "form-2"];
    const second = instructor("due", ["form-1"]);
    second.forms = ["form-1", "course-x", "form-2", "course-y"];
    const learning = instructor("tre", ["form-1"]);
    learning.training = { formId: "course-x", startedAt: 1_000, completesAt: 3_000, trainingTrack: "athlete" };

    expect(getAvailableInstructorCourseCount([first, second, learning])).toBe(3);
    expect(getAvailableInstructorCourses([first, second, learning])).toEqual([
      { instructor: first, formId: "form-2" },
      { instructor: second, formId: "form-2" },
      { instructor: second, formId: "course-y" },
    ]);
  });

  it("averages active lessons and keeps equipment waits at zero", () => {
    const initial = createInitialState(1_000);
    const instructors = [instructor("uno", ["form-1"]), instructor("due", ["form-1"])];
    const contacts = initial.contacts.slice(0, 2).map((contact, index) => ({
      ...contact,
      status: "enrolled" as const,
      training: {
        formId: "form-1" as const,
        startedAt: 1_000,
        completesAt: 2_000,
        status: index === 0 ? "running" as const : "waitingForEquipment" as const,
        instructorId: instructors[index].id,
      },
    }));
    const state = { contacts, collaborators: instructors };
    const entries = getInstructorTeachingEntries(state);

    expect(entries).toHaveLength(2);
    expect(getInstructorTeachingEntries(state)).toBe(entries);
    expect(getAggregateInstructorProgress(entries, 1_500)).toBe(25);
  });

  it("includes active Technician courses but excludes SIS reservations", () => {
    const active = {
      ...instructor("active", ["form-1"]),
      technicianCourse: {
        formId: "form-1" as const,
        startedAt: 1_000,
        completesAt: 11_000,
        status: "running" as const,
        trainingTrack: "technician" as const,
        trainingPhase: "technician" as const,
      },
    };
    const reserved = {
      ...instructor("reserved", ["form-1"]),
      technicianCourseReservation: {
        formId: "form-1" as const,
        bookedAt: 1_000,
        eligibleMonth: 7,
      },
    };
    const collaborators = [active, reserved];

    const entries = getTechnicianCourseEntries(collaborators);

    expect(entries.map((entry) => entry.id)).toEqual([active.id]);
    expect(getTechnicianCourseEntries(collaborators)).toBe(entries);
  });
});
