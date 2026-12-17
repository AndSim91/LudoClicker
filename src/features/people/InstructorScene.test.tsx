import { fireEvent, render } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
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
    expect(container.querySelectorAll('.iscene-arm.k1[data-joined="true"] .athlete-hand')).toHaveLength(6);
    expect(container.querySelector(".iscene-staff, .athlete-free-arm")).toBeNull();
  });

  it("mantiene il braccio libero a lezione di Forma 4 lunga anche se il campione della scuola è misto", () => {
    const profile = athleteProfile(["form-3-long"], "a", "form-4-long");
    const { container } = render(<InstructorScene {...props} studentsInCourses={1}
      weaponShares={{ long: 0, staff: 0, dual: 5 }} profiles={[profile]} />);
    expect(container.querySelector(".iscene-arm.is-back, .iscene-arm[data-joined]")).toBeNull();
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
    expect(container.querySelectorAll(".iscene-box:not(.iscene-bulb)")).toHaveLength(9);
    expect(container.querySelectorAll(".is-back-row")).toHaveLength(4);
    expect(container.querySelectorAll(".iscene-staff").length).toBeGreaterThan(0);
    expect(container.querySelector(".iscene-arm.k3")).not.toBeNull();
    expect(container.querySelector('path[fill="#2f8a64"]')).not.toBeNull();
  });

  it("turns the tunic lilac with a Tecnico and lets the instructor practise his sword tricks when no course runs", () => {
    const { container } = render(<InstructorScene {...props} hasTechnician studentsInCourses={0} />);
    expect(container.querySelectorAll(".is-back-row")).toHaveLength(0);
    expect(container.querySelector(".iscene-idle .iscene-idle-spin")).not.toBeNull();
    expect(container.querySelector('path[fill="#a68ad6"]')).not.toBeNull();
  });
});
