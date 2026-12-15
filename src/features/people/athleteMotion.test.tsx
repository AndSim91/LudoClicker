import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { BoutPair } from "../arena/BoutPair";
import { applyBoutEvent, startBoutView } from "../arena/boutChoreography";
import { athleteProfile, NOVICE, type PairProfiles } from "./athleteMotion";
import { athletePose } from "./athleteShape";
import { Fighter, GymActor } from "./GymPair";

describe("Forme degli atleti", () => {
  it("ricava la Forma dalla lezione o dalle Forme conseguite, indipendentemente dalla divisa", () => {
    expect(athleteProfile([], "a")).toEqual(NOVICE);
    expect(athleteProfile(["form-1"], "a", "course-x")).toEqual({ form: 1, uniform: "initiate" });
    expect(athleteProfile(["form-2"], "a", "course-y")).toEqual({ form: 2, uniform: "initiate" });
    expect(athleteProfile(["form-5-staff"], "a", "form-3-long").form).toBe(3);
    expect(athleteProfile(["form-4-double", "form-2"], "a").form).toBe(4);
    expect(athleteProfile(["form-5-long"], "a", "agonist-course").form).toBe(5);
    expect(athleteProfile(["form-6", "form-3-long"], "a").form).toBe(6);
    expect(athleteProfile(["form-7", "course-y"], "a").form).toBe(7);
  });

  it("sceglie il ramo del corso, poi quello più avanzato e a parità la preferenza", () => {
    const forms = ["form-5-staff", "form-5-long", "form-3-double"] as const;
    expect(athleteProfile(forms, "a", "form-4-double")).toMatchObject({ form: 4, branch: "Doppia spada corta" });
    expect(athleteProfile(forms, "a", undefined, ["Staffa"])).toMatchObject({ form: 5, branch: "Staffa" });
    expect(athleteProfile(forms, "a", undefined, ["Doppia spada corta"]).branch).toBe("Spada Lunga");
  });

  for (const branch of ["long", "double", "staff"] as const) {
    it(`conserva il carattere delle tre Forme in palestra e in finale per ${branch}`, () => {
      for (const form of [3, 4, 5] as const) {
        const profile = athleteProfile([`form-${form}-${branch}`], "b");
        const props = { profile, x: 80, facing: -1 as const, saber: "#55ddff", accent: "roll" as const };
        const view = render(<><svg><Fighter {...props} /></svg><GymActor {...props} /></>);
        expect(view.container.querySelectorAll(`[data-form="${form}"]`)).toHaveLength(2);
        expect(view.container.querySelectorAll('[data-motion="roll"]')).toHaveLength(form === 4 ? 2 : 0);
        expect(view.container.querySelectorAll(".sport-light.is-dual")).toHaveLength(branch === "double" ? 4 : 0);
        expect(view.container.querySelectorAll(".sport-light.is-staff")).toHaveLength(branch === "staff" ? 2 : 0);
        expect(view.container.querySelectorAll(".athlete-hand")).toHaveLength(4);
        expect(view.container.querySelectorAll(".athlete-sleeve")).toHaveLength(4);
        view.rerender(<svg><Fighter {...props} unarmed /></svg>);
        expect(view.container.querySelector(".sport-light, .gym-saber, [data-motion]")).toBeNull();
        view.unmount();
      }
    });
  }

  it("tiene unite le mani dei Novizi anche nei fotogrammi intermedi e le libera alla dichiarazione", () => {
    for (const facing of [1, -1] as const) {
      const poses = [
        athletePose(50, facing, "guard", { form: 1 }),
        athletePose(50, facing, "attack", { form: 1 }),
        athletePose(50, facing, "attack", { form: 1, tip: { x: 50 + 35 * facing, y: 121 } }),
      ];
      for (const pose of poses) {
        expect(pose.joined).toBe(true);
        expect(pose.arms).toHaveLength(2);
        const [ax, ay] = pose.arms[0][2]!;
        const [bx, by] = pose.arms[1][2]!;
        expect(Math.hypot(ax - bx, ay - by)).toBeCloseTo(5.4);
      }
      const oh = athletePose(50, facing, "guard", { form: 1, declare: true });
      expect(oh.joined).toBe(false);
      expect(oh.arms).toHaveLength(2);
      expect(athletePose(50, facing, "attack", { form: 1, unarmed: true }).joined).toBe(false);
    }
  });

  it("disegna la Forma 4 a una mano in guardia, in movimento e su entrambi i lati", () => {
    const profile = athleteProfile(["form-4-long"], "b");
    for (const facing of [1, -1] as const) {
      for (const pose of ["guard", "attack"] as const) {
        const { container, unmount } = render(<svg><Fighter x={25} facing={facing} pose={pose} profile={profile} saber="blue" /></svg>);
        expect(container.querySelector("[data-joined]")).toBeNull();
        expect(container.querySelectorAll(".athlete-sleeve")).toHaveLength(2);
        expect(container.querySelectorAll(".athlete-free-arm .athlete-hand")).toHaveLength(1);
        expect(container.querySelector(".is-near .athlete-sleeve")).not.toBeNull();
        unmount();
      }
    }
  });

  it("sovrappone al busto la sola manica vicina quando le mani sono unite", () => {
    const { container } = render(<svg><Fighter x={25} facing={1} profile={NOVICE} saber="blue" /></svg>);
    expect(container.querySelector(".athlete-arms > .is-far + .athlete-torso + .is-near .athlete-sleeve")).not.toBeNull();
  });

  it("riserva salto e rotolata alla Forma 4 nelle pause dello scambio", () => {
    const profiles: PairProfiles = [NOVICE, athleteProfile(["form-4-long"], "b")];
    const pair = (ms: number, recovery?: number) => (
      <svg><BoutPair stage={{ left: 30, right: 92 }} profiles={profiles} sabers={{ a: "red", b: "blue" }}
        view={applyBoutEvent(startBoutView(), { type: "move", t: 0, ms, recovery, steps: [1, 3] })} /></svg>
    );
    const { container, rerender } = render(pair(400, 1));
    expect(container.querySelector('[data-form="1"]')).not.toHaveAttribute("data-motion");
    expect(container.querySelector('[data-form="4"]')).toHaveAttribute("data-motion", "jump");
    rerender(pair(400, 2));
    expect(container.querySelector('[data-form="4"]')).toHaveAttribute("data-motion", "roll");
    expect(container.querySelector('[data-motion="roll"] .athlete-free-arm')).not.toBeNull();
    rerender(pair(230, 2));
    expect(container.querySelector("[data-motion]")).toBeNull();
    rerender(pair(400));
    expect(container.querySelector("[data-motion]")).toBeNull();
  });
});
