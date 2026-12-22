import { describe, expect, it } from "vitest";
import { syncCourseXTitles } from "./courseXTitles";
import type { FormId } from "./types";

describe("Corso X titles", () => {
  it("follow Forma 1 + Forma 2, for Istruttori and Tecnici", () => {
    const synced = syncCourseXTitles({
      forms: ["form-1", "form-2", "course-y"] as FormId[],
      instructorForms: ["form-1", "form-2"] as FormId[],
      technicianForms: ["form-1", "course-x"] as FormId[],
      eLearningInstructorForms: ["form-2"] as FormId[],
    });
    expect(synced.forms).toEqual(["form-1", "course-x", "form-2", "course-y"]);
    expect(synced.instructorForms).toEqual(["form-1", "form-2", "course-x"]);
    expect(synced.technicianForms).toEqual(["form-1"]);
    expect(synced.eLearningInstructorForms).toEqual(["form-2", "course-x"]);
    expect(syncCourseXTitles(synced)).toBe(synced);
  });

  it("conserva il Corso X frequentato da allievo anche senza entrambi gli attestati", () => {
    const forms: FormId[] = ["form-1", "course-x", "form-2"];
    const holder = { forms, instructorForms: ["form-1"] as FormId[] };
    expect(syncCourseXTitles(holder)).toBe(holder);
    expect(syncCourseXTitles({ forms, instructorForms: ["form-1", "form-2"] }).forms).toBe(forms);
  });

  it("keeps the same object when nothing changes", () => {
    const holder = { forms: ["form-1", "form-2"] as FormId[], instructorForms: ["form-1"] as FormId[] };
    expect(syncCourseXTitles(holder)).toBe(holder);
  });
});
