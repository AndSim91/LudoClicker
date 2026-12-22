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

const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms));

it("sincronizza allievi, istruttore e conteggio ogni 10 secondi anche se la scuola cambia di continuo", () => {
  vi.useFakeTimers();
  const students = [pupil("a"), pupil("b"), pupil("c")];
  const view = render(lesson(students));
  const seats = () => [...view.container.querySelectorAll("[data-lesson-seat]")];
  const first = seats();
  const guide = () => view.container.querySelector(".is-instructor .iscene-form");
  for (let i = 0; i < 9; i++) {
    wait(1_000);
    view.rerender(lesson(students, i % 2, "form-7"));
  }
  wait(999);
  view.rerender(lesson([pupil("new", "form-4-double")], 1, "form-7"));
  expect(guide()).toHaveAttribute("data-form", "5");
  expect(guide()).toHaveAttribute("data-specialty", "staff");
  expect(view.getByText("3 allievi")).toBeTruthy();
  expect(seats()).toHaveLength(3);
  seats().forEach((seat, i) => expect(seat).toBe(first[i]));
  wait(1);
  expect(guide()).toHaveAttribute("data-form", "7");
  expect(view.getByText("1 allievo")).toBeTruthy();
  expect(seats()).toHaveLength(1);
  expect(seats()[0].querySelector(".iscene-form")).toHaveAttribute("data-specialty", "dual");
});

it.each([0, 1])("mantiene la pausa per dieci secondi interi partendo da %i allievi", count => {
  vi.useFakeTimers();
  const students = [pupil("a", "form-2")];
  const view = render(lesson(students, count));
  const seated = () => view.container.querySelector("[data-lesson-seat]");
  if (count) {
    view.rerender(lesson(students, 0));
    wait(9_999);
    expect(seated()).not.toBeNull();
    wait(1);
  }
  expect(seated()).toBeNull();
  view.rerender(lesson(students, 1));
  wait(9_999);
  expect(seated()).toBeNull();
  expect(view.container.querySelector(".iscene-idle")).toBeTruthy();
  expect(view.getByText("0 allievi")).toBeTruthy();
  wait(1);
  expect(seated()?.querySelector(".athlete-half-lunge")).toBeTruthy();
  expect(view.getByText("1 allievo")).toBeTruthy();
});

it.each([
  ["form-2", ".hl-joint[data-lesson-cycle]"],
  ["form-4-double", '.dual-arm[data-hand="near"]'],
  ["form-3-staff", ".iscene-staff"],
] as const)("per %s i gesti non cambiano l'allievo e il movimento ridotto evita ricambi casuali", (form, selector) => {
  vi.useFakeTimers();
  const students = [pupil("a", form), pupil("b")];
  document.documentElement.classList.add("reduce-motion");
  const view = render(lesson(students, 1));
  const seat = () => view.container.querySelector('[data-lesson-seat="0"]')!;
  const first = seat();
  wait(10_000);
  expect(seat()).toBe(first);
  document.documentElement.classList.remove("reduce-motion");
  view.rerender(lesson([pupil("new", "form-5-long")], 1));
  wait(9_999);
  fireEvent.animationIteration(first.querySelector(selector)!);
  expect(seat()).toBe(first);
  wait(1);
  expect(seat()).not.toBe(first);
});
