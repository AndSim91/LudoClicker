import { cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { athleteProfile } from "./athleteMotion";
import { dualLesson } from "./dualLesson";
import { halfLungeCSS, parts } from "./halfLungeAnimation";
import { LessonAthlete } from "./LessonAthlete";
import { lessonProgram, pickTechnique } from "./lessonTechniques";

afterEach(cleanup);

it("sceglie solo le specialità disponibili senza sorteggi per le sequenze uniche", () => {
  const random = vi.fn();
  for (const form of [1, 2, 6, 7] as const) {
    for (const kind of ["staff", "dual", "long"] as const) {
      const { weapon, moves } = lessonProgram(form, kind);
      expect(weapon).toBe("long");
      expect(pickTechnique(moves, undefined, random)).toBe(moves[0]);
    }
  }
  expect(random).not.toHaveBeenCalled();
  for (const form of [3, 4, 5] as const) {
    expect(lessonProgram(form, "dual").moves).toEqual(["alternating"]);
    expect(lessonProgram(form, "staff").moves).toEqual(["otto", "mulino", "spazzata"]);
  }
  expect(lessonProgram(1, "long").moves).toEqual(["head-cut", "cut"]);
  expect(lessonProgram(3, "long").moves).toEqual(["derived-guard", "cut-parry"]);
  expect(lessonProgram(4, "long").moves).toEqual(["rin-cut", "cut-parry"]);
  expect(lessonProgram(5, "long").moves).toEqual(["cut-parry"]);
  expect(lessonProgram(6, "long").moves).toEqual(["inverse-rin-cut", "cut-parry"]);
});

it("mantiene tutte le articolazioni con posizioni già risolte e tempi di spinta e recupero", () => {
  expect(Object.keys(parts)).toHaveLength(11);
  for (const { animationName, transform } of Object.values(parts)) {
    expect(halfLungeCSS).toContain(`@keyframes ${animationName} {`);
    expect(halfLungeCSS).toContain(`92%, 100% { transform: ${transform};`);
  }
  expect(halfLungeCSS).not.toContain("var(");
  expect(halfLungeCSS.match(/function: ease-in;/g)).toHaveLength(11);
  expect(halfLungeCSS.match(/function: ease-out;/g)).toHaveLength(11);
  for (const f of [-1, 1] as const) {
    const regular = dualLesson(f, false);
    expect(dualLesson(f, false)).toBe(regular);
    expect(regular.css).not.toContain("var(");
    expect(regular.css).toContain(`rotate(${f * 46}deg)`);
    expect(dualLesson(f, true).css).toContain(`rotate(${f * 63}deg)`);
  }
});

it("indica un solo recupero per atleta anche con due mani, salti o più luci", () => {
  const courses = ["form-1", "form-2", "form-3-long", "form-3-staff", "form-3-double",
    "form-4-long", "form-4-staff", "form-4-double", "form-5-long", "form-5-staff", "form-5-double",
    "form-6", "form-7"] as const;
  const { container } = render(<>{courses.map(course => (
    <LessonAthlete key={course} x={80} f={-1} level={3} delay={.2} color="blue" sample="long"
      profile={athleteProfile([], "a", course)} />
  ))}</>);
  const actors = container.querySelectorAll(".iscene-form");
  expect(actors).toHaveLength(courses.length);
  for (const actor of actors) expect(actor.querySelectorAll("[data-lesson-cycle]")).toHaveLength(1);
  const staff = container.querySelector('[data-specialty="staff"]')!;
  const before = staff.getAttribute("data-technique");
  fireEvent.animationIteration(staff.querySelector(".iscene-arm")!);
  expect(staff).toHaveAttribute("data-technique", before);
  fireEvent.animationIteration(staff.querySelector("[data-lesson-cycle]")!);
  expect(staff).not.toHaveAttribute("data-technique", before);
  expect(container.querySelector('[data-specialty="staff"]')).toBe(staff);
});
