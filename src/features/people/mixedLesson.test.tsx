import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { createInitialState } from "../../game/initialState";
import type { FormId } from "../../game/types";
import { InstructorScene } from "./InstructorScene";
import { fillLesson, highestLesson, sampleLesson, type LessonSchool } from "./mixedLesson";

const base = createInitialState(1_000).contacts[0];
function pupil(id: string, ...forms: FormId[]) {
  return { ...base, id, forms, status: "enrolled" as const, rarity: "common" as const, formBranchPreferences: [] };
}

function lesson(contacts: LessonSchool["contacts"], count = 3, course: FormId = "form-5-staff") {
  return (
    <InstructorScene school={{ contacts, collaborators: [], entries: [] }}
      activeMembers={500} studentsInCourses={count} schoolYear={1}
      coverage={["form-1", course, "form-2"]} hasInstructors hasTechnician={false}>
      <b>{count} {count === 1 ? "allievo" : "allievi"}</b>
    </InstructorScene>
  );
}

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
  document.documentElement.classList.remove("reduce-motion");
});

it("rappresenta livelli e armi, anche dall'archivio, senza duplicare i posti", () => {
  const school: LessonSchool = {
    contacts: [pupil("a"), pupil("b"), pupil("c", "form-3-double")],
    collaborators: [], entries: [],
    memberGroups: [{ count: 10_000, forms: ["form-4-staff"], rarity: "common", source: "event" }],
  };
  const pool = sampleLesson(school, 3);
  expect(pool.length).toBeLessThan(10);
  const picked = fillLesson(pool, 3, []);
  expect(picked.map(p => p.form)).toEqual([1, 3, 4]);
  expect(picked.map(p => p.branch)).toEqual([undefined, "Doppia spada corta", "Staffa"]);
  const next = sampleLesson(school, 1, picked, 1);
  expect(next.every(candidate => picked.every(p => p.id !== candidate.id))).toBe(true);
  expect(highestLesson(["form-5-staff", "form-4-double", "course-y"])).toBe("form-5-staff");
  expect(highestLesson(["form-2", "course-y"])).toBe("form-2");
});

it("cambia soltanto il posto previsto a fine esercizio e usa la scuola aggiornata", () => {
  vi.useFakeTimers();
  vi.spyOn(Math, "random").mockReturnValue(0);
  const students = [pupil("a"), pupil("b"), pupil("c")];
  const view = render(lesson(students));
  const seat = (i: number) => view.container.querySelector(`[data-lesson-seat="${i}"]`)!;
  const guide = () => view.container.querySelector(".is-instructor .iscene-form");
  const [first, second, third] = [seat(0), seat(1), seat(2)];
  const cycle = (seat: Element) => seat.querySelector("[data-lesson-cycle]")!;
  expect(guide()).toHaveAttribute("data-form", "5");
  expect(guide()).toHaveAttribute("data-specialty", "staff");
  act(() => vi.advanceTimersByTime(29_999));
  view.rerender(lesson([pupil("new", "form-4-double"), ...students], 1, "form-7"));
  expect(guide()).toHaveAttribute("data-form", "7");
  expect(view.getByText("1 allievo")).toBeTruthy();
  fireEvent.animationIteration(cycle(first));
  expect(seat(0)).toBe(first);
  act(() => vi.advanceTimersByTime(1));
  fireEvent.animationIteration(cycle(second));
  expect(seat(0)).toBe(first);
  fireEvent.animationIteration(cycle(first));
  expect(seat(0)).not.toBe(first);
  expect(seat(0).querySelector(".iscene-form")).toHaveAttribute("data-specialty", "dual");
  expect(seat(1)).toBe(second);
  expect(seat(2)).toBe(third);
  view.rerender(lesson(students, 0));
  expect(view.container.querySelector("[data-lesson-seat]")).toBeNull();
  expect(view.container.querySelector(".iscene-idle")).toBeTruthy();
  view.rerender(lesson([pupil("again", "form-2")], 1));
  expect(seat(0).querySelector(".athlete-half-lunge")).toBeTruthy();
});

it.each([
  ["form-2", ".hl-joint[data-lesson-cycle]"],
  ["form-4-double", '.dual-arm[data-hand="near"]'],
  ["form-3-staff", ".iscene-staff"],
] as const)("per %s aspetta il ciclo del gesto e rispetta la riduzione del movimento", (form, selector) => {
  vi.useFakeTimers();
  const students = [pupil("a", form), pupil("b")];
  document.documentElement.classList.add("reduce-motion");
  const view = render(lesson(students, 1));
  const current = () => view.container.querySelector('[data-lesson-seat="0"]')!;
  const first = current();
  const joint = first.querySelector(selector)!;
  act(() => vi.advanceTimersByTime(54_000));
  fireEvent.animationIteration(joint);
  expect(current()).toBe(first);
  document.documentElement.classList.remove("reduce-motion");
  view.rerender(lesson(students, 1));
  act(() => vi.advanceTimersByTime(54_000));
  const part = first.querySelector(":is(.hl-joint,.dual-wrist,.iscene-arm):not([data-lesson-cycle])")!;
  fireEvent.animationIteration(part);
  if (joint.firstElementChild) fireEvent.animationIteration(joint.firstElementChild);
  expect(current()).toBe(first);
  fireEvent.animationIteration(joint);
  expect(current()).not.toBe(first);
});
