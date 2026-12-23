import { fireEvent, render } from "@testing-library/react";
import { describe, expect, it, onTestFinished, vi } from "vitest";
import { createInitialState } from "../../game/initialState";
import { GYM_SABER_COLORS } from "../../content/gymStages";
import { GymScene } from "./GymScene";
import { trainingBlade } from "./athleteEquipment";
import { InstructorScene } from "./InstructorScene";
import { athleteProfile, NOVICE } from "./athleteMotion";

const props = {
  activeMembers: 600,
  rarityCounts: { common: 500, rare: 50 },
  weaponShares: { long: 6, staff: 4, dual: 0 },
  schoolYear: 2,
  coverage: ["form-1", "form-2", "course-y", "form-3-staff"] as const,
  hasInstructors: true,
  hasTechnician: false,
};

describe("InstructorScene", () => {
  it("mantiene il pavimento raggiungibile dalla lezione dopo il caricamento del disegno", () => {
    const original = Object.getOwnPropertyDescriptor(SVGElement.prototype, "getBBox");
    Object.defineProperty(SVGElement.prototype, "getBBox", {
      configurable: true, value: () => new DOMRect(0, 0, 1440, 200),
    });
    onTestFinished(() => {
      if (original) Object.defineProperty(SVGElement.prototype, "getBBox", original);
      else Reflect.deleteProperty(SVGElement.prototype, "getBBox");
    });
    const initial = createInitialState(1_000);
    const { container } = render(<>
      <GymScene state={{ ...initial, school: { ...initial.school, activeMembers: 10_000 } }} />
      <InstructorScene {...props} activeMembers={10_000} studentsInCourses={1} profiles={[NOVICE]} />
    </>);
    const source = container.querySelector('.iscene-backdrop use[href="#gym-surface"]')!;
    const surface = container.querySelector(source.getAttribute("href")!)!;
    const image = surface.querySelector("image")!;
    fireEvent.load(image);
    expect(surface).not.toHaveAttribute("display", "none");
    expect(image).not.toHaveAttribute("visibility", "hidden");
    expect(surface.querySelector("g")).toHaveAttribute("display", "none");
  });

  it("riusa gli elementi della palestra durante i cambi di sede", () => {
    const initial = createInitialState(1_000);
    const school = (activeMembers: number) => (
      <>
        <GymScene state={{ ...initial, school: { ...initial.school, activeMembers } }} />
        <InstructorScene {...props} activeMembers={activeMembers} studentsInCourses={1} profiles={[NOVICE]} />
      </>
    );
    const view = render(school(0));
    for (const [members, venue] of [[0, "room"], [50, "room"], [500, "academy"], [10_000, "hall"]] as const) {
      view.rerender(school(members));
      const scene = view.container.querySelector(".iscene-backdrop")!;
      expect(scene).toHaveClass("is-" + venue);
      expect(scene).toHaveAttribute("data-members", String(members));
      expect(scene.querySelector(".gym-bulb") !== null).toBe(members < 50);
      for (const layer of ["#gym-walls", "#gym-interior", "#gym-surface"]) {
        expect(scene.querySelectorAll(`use[href="${layer}"]`)).toHaveLength(1);
      }
      for (const layer of scene.querySelectorAll("use")) {
        expect(view.container.querySelectorAll(layer.getAttribute("href")!)).toHaveLength(1);
      }
    }
  });

  it("in Forma 2 esegue il semiaffondo a una mano e mantiene il blu anche durante il Corso Y", () => {
    const profiles = [
      { ...athleteProfile(["form-1"], "a", "form-2"), id: "a", rarity: "legendary" as const },
      { ...athleteProfile(["form-2"], "b", "course-y"), id: "b", rarity: "secret-legendary" as const },
    ];
    const { container } = render(<InstructorScene {...props} studentsInCourses={2} profiles={profiles} />);
    expect(container.querySelectorAll(".athlete-half-lunge")).toHaveLength(3);
    expect(container.querySelectorAll(".athlete-half-lunge .athlete-head")).toHaveLength(3);
    expect(container.querySelector(".iscene-arm, .iscene-staff")).toBeNull();
    const pupils = container.querySelectorAll(".iscene-box:not(.is-instructor) .sport-light");
    expect(pupils).toHaveLength(2);
    for (const blade of pupils) expect(blade).toHaveAttribute("color", GYM_SABER_COLORS.common);
    expect(container.querySelector(".is-instructor .sport-light")).toHaveAttribute("color", GYM_SABER_COLORS.legendary);
  });

  it("dopo Y usa l'identità di chi segue il corso su entrambe le lame", () => {
    const profiles = [
      { ...athleteProfile(["course-y"], "a", "form-3-double"), id: "a", rarity: "secret-legendary" as const },
      { ...athleteProfile(["course-y"], "b", "form-4-staff"), id: "b", rarity: "legendary" as const },
      { ...athleteProfile(["course-y"], "c", "form-5-long"), id: "c", rarity: "rare" as const },
    ];
    const { container } = render(<InstructorScene {...props} studentsInCourses={3} profiles={profiles} />);
    for (const pupil of profiles) {
      const selector = '.iscene-box:not(.is-instructor) [data-form="' + pupil.form + '"]';
      const blades = container.querySelectorAll(selector + " .sport-glow");
      expect(blades).toHaveLength(pupil.branch === "Spada Lunga" ? 1 : 2);
      for (const blade of blades) {
        expect(blade.closest(".sport-light")).toHaveAttribute("color", trainingBlade(pupil.uniform, pupil.rarity, pupil.id));
      }
    }
  });

  it("cambia presa sul bastone solo al termine della sequenza di lezione", () => {
    const profile = athleteProfile([], "b", "form-4-staff");
    const { container } = render(<InstructorScene {...props} studentsInCourses={1} profiles={[profile]} />);
    const staff = container.querySelector(".iscene-staff")!;
    const hands = () => staff.querySelectorAll(".athlete-hand");
    expect(hands()).toHaveLength(2);
    const random = vi.spyOn(Math, "random");
    try {
      random.mockReturnValue(.1);
      fireEvent.animationIteration(staff);
      expect(hands()).toHaveLength(0);
      random.mockReturnValue(.8);
      fireEvent.animationIteration(staff);
      expect(hands()).toHaveLength(2);
    } finally {
      random.mockRestore();
    }
  });

  it("in Forma 1 allievi e istruttore muovono insieme le due mani", () => {
    const { container } = render(<InstructorScene {...props} studentsInCourses={2}
      weaponShares={{ long: 0, staff: 5, dual: 5 }} profiles={[NOVICE, NOVICE]} />);
    expect(container.querySelectorAll('[data-technique="head-cut"] .athlete-hand')).toHaveLength(6);
    expect(container.querySelector(".iscene-staff, .athlete-free-arm")).toBeNull();
  });

  it("mantiene il braccio libero a lezione di Forma 4 lunga anche se il campione della scuola è misto", () => {
    const profile = athleteProfile(["form-3-long"], "a", "form-4-long");
    const { container } = render(<InstructorScene {...props} studentsInCourses={1}
      weaponShares={{ long: 0, staff: 0, dual: 5 }} profiles={[profile]} />);
    expect(container.querySelectorAll('[data-technique="rin-cut"]')).toHaveLength(2);
    expect(container.querySelectorAll(".athlete-free-arm")).toHaveLength(1);
  });

  it("il ramo scelto vale per allievi e istruttore senza cambiare la Forma", () => {
    const profiles = [
      athleteProfile([], "a", "form-4-staff"),
      athleteProfile([], "b", "form-3-double"),
      athleteProfile([], "c", "form-5-double"),
    ];
    const { container } = render(<InstructorScene {...props} studentsInCourses={3} profiles={profiles}
      weaponShares={{ long: 1, staff: 0, dual: 0 }} />);
    expect(container.querySelectorAll('[data-form="4"] .iscene-staff .sport-glow')).toHaveLength(4);
    for (const form of [3, 5]) {
      expect(container.querySelectorAll(`[data-form="${form}"] .sport-light.is-dual`)).toHaveLength(2);
    }
    expect(container.querySelectorAll(".athlete-tuck")).toHaveLength(2);
  });

  it("draws up to eight students on two rows, with the members' weapons, and the instructor in green", () => {
    const { container } = render(<InstructorScene {...props} studentsInCourses={30} />);
    expect(container.querySelectorAll(".iscene-box")).toHaveLength(9);
    expect(container.querySelectorAll(".is-back-row")).toHaveLength(4);
    expect(container.querySelectorAll(".iscene-staff").length).toBeGreaterThan(0);
    expect(container.querySelector(".iscene-form.k3 [data-lesson-cycle]")).not.toBeNull();
    expect(container.querySelector('path[fill="var(--role-instructor)"]')).not.toBeNull();
  });

  it("turns the tunic lilac with a Tecnico and lets the instructor practise his sword tricks when no course runs", () => {
    const { container } = render(<InstructorScene {...props} hasTechnician studentsInCourses={0} />);
    expect(container.querySelectorAll(".is-back-row")).toHaveLength(0);
    expect(container.querySelector(".iscene-idle .iscene-idle-spin")).not.toBeNull();
    expect(container.querySelector(".iscene-idle .athlete-head")).toHaveAttribute("stroke", expect.stringContaining("--kit-light"));
    expect(container.querySelector('path[fill="var(--role-technician)"]')).not.toBeNull();
  });
});
