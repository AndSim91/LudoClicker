import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { pickTechniqueForm } from "../../game/athleteStats";
import { BoutPair } from "../arena/BoutPair";
import { applyBoutEvent, startBoutView } from "../arena/boutChoreography";
import { athleteProfile, NOVICE, practiceProfile, type PairProfiles } from "./athleteMotion";
import { athletePose } from "./athleteShape";
import { POSES } from "./athletePoses";
import { Fighter, GymActor } from "./GymPair";

describe("Forme degli atleti", () => {
  it("ridistribuisce i pesi sulle sole Forme a disposizione, dalla più alta alla più bassa", () => {
    const ranks = [7, 6, 5, 4, 3, 2, 1] as const;
    for (let count = 1; count <= ranks.length; count++) {
      const forms = ranks.slice(-count);
      const expected = [45, 30, 15, 10, 6, 4, 2].slice(0, count);
      const total = expected.reduce((sum, weight) => sum + weight, 0);
      const hits = forms.map(() => 0);
      // Un campione al centro di ogni intervallo unitario, senza casualità nei test.
      for (let i = 0; i < total; i++) {
        const form = pickTechniqueForm(forms, (i + .5) / total);
        hits[forms.indexOf(form)]++;
      }
      expect(hits).toEqual(expected);
      expect(pickTechniqueForm(forms, 1)).toBe(1);
    }
  });

  it("limita le tecniche a quelle apprese con l'arma in mano anche dopo le Forme 6 e 7", () => {
    const forms = ["form-1", "course-x", "form-2", "course-y", "form-3-long", "form-4-long",
      "form-3-double", "form-4-double", "form-3-staff", "form-4-staff", "form-5-staff", "form-6", "form-7"] as const;
    expect(athleteProfile(forms, "a")).toMatchObject({ branch: "Staffa", form: 5, repertoire: [5, 4, 3] });
    expect(practiceProfile(forms, "a", undefined, ["Doppia spada corta"])).toMatchObject({
      branch: "Doppia spada corta", form: 4, repertoire: [4, 3],
    });
    expect(practiceProfile(forms, "a", undefined, ["Spada Lunga"])).toMatchObject({
      branch: "Spada Lunga", form: 7, repertoire: [7, 6, 4, 3, 2, 1],
    });
  });

  it("riserva la Forma in studio alla lezione fino al completamento del corso", () => {
    const forms = ["form-1", "form-2", "course-y", "form-3-long"] as const;
    const lesson = athleteProfile(forms, "a", "form-4-long");
    const free = practiceProfile(forms, "a", "form-4-long");
    expect(lesson.form).toBe(4);
    expect(free).toMatchObject({ form: 3, repertoire: [3, 2, 1], uniform: lesson.uniform });
    expect(practiceProfile(forms, "a", "form-3-staff").branch).toBe("Spada Lunga");
  });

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
        const layer = view.container.querySelector(".gym-actor > .gym-layer.gym-breath")!;
        expect(layer.querySelector(".sport-light")).not.toBeNull();
        if (form === 4) expect(layer).toHaveAttribute("data-motion", "roll");
        expect(view.container.querySelectorAll('[data-motion="roll"]')).toHaveLength(form === 4 ? 2 : 0);
        expect(view.container.querySelectorAll(".sport-light.is-dual")).toHaveLength(branch === "double" ? 4 : 0);
        expect(view.container.querySelectorAll(".sport-light.is-staff")).toHaveLength(branch === "staff" ? 2 : 0);
        expect(view.container.querySelectorAll(".athlete-hand")).toHaveLength(4);
        expect(view.container.querySelectorAll(".athlete-sleeve")).toHaveLength(4);
        if (branch === "staff") {
          expect(view.container.querySelectorAll(".is-staff .athlete-hand")).toHaveLength(4);
          expect(view.container.querySelector(".athlete-free-arm")).toBeNull();
          expect(athletePose(0, 1, "guard", { form, special: "staff", singleStaff: true }).joined).toBe(true);
          expect(athletePose(0, 1, "guard", { form, special: "staff", declare: true }).joined).toBe(false);
        }
        view.rerender(<svg><Fighter {...props} unarmed /></svg>);
        expect(view.container.querySelector(".sport-light, [data-motion]")).toBeNull();
        view.unmount();
      }
    });
  }

  it("in attesa usa le stesse due braccia in palestra e in gara e sospende l'onda durante il cambio", () => {
    const props = { profile: athleteProfile(["form-3-double"], "a"), x: 80, facing: -1 as const, saber: "blue" };
    const pair = (guard: ReturnType<typeof POSES.readyGuard>) =>
      <><GymActor {...props} guard={guard} /><svg><Fighter {...props} guard={guard} /></svg></>;
    const { container, rerender } = render(pair(POSES.readyGuard(props.profile, 2)));
    expect(container.querySelectorAll('[data-guard="dual"] .dual-arm .dual-wrist .is-dual')).toHaveLength(4);
    expect(container.querySelectorAll('[data-hand="far"][data-active="true"]')).toHaveLength(2);
    rerender(pair(POSES.readyGuard(props.profile, 2, "prepare")));
    expect(container.querySelector("[data-guard]")).toBeNull();
    expect(container.querySelectorAll('[data-hand="near"][data-active="true"]')).toHaveLength(2);
  });

  it("distingue la guardia delle Forme e dà al bastone un ritmo più lento", () => {
    const wave = (form: 1 | 2 | 3 | 4 | 5 | 6 | 7, staff = false) =>
      POSES.readyGuard({ form, uniform: "initiate", branch: staff ? "Staffa" : "Spada Lunga" }).wave!;
    expect(wave(2).angle).toBeGreaterThan(wave(1).angle);
    for (const staff of [false, true]) {
      expect(wave(3, staff).angle).toBeLessThan(wave(5, staff).angle);
      expect(wave(4, staff).lift).toBeGreaterThan(wave(5, staff).lift);
      expect(wave(6, staff).ms).toBeGreaterThan(wave(3, staff).ms);
      expect(wave(7, staff).ms).toBeLessThan(wave(4, staff).ms);
    }
    expect(wave(4, true).ms).toBeGreaterThan(wave(4).ms);
  });

  it("riserva l'oscillazione di spada e bastone alle pause in palestra e in gara", () => {
    const profiles: PairProfiles = [NOVICE, athleteProfile(["form-5-staff"], "b")];
    const draw = (view = startBoutView()) =>
      <svg><BoutPair stage={{ left: 30, right: 92 }} profiles={profiles} sabers={{ a: "red", b: "blue" }} view={view} /></svg>;
    const { container, rerender } = render(<>{draw()}{profiles.map((profile, i) =>
      <GymActor key={i} x={i * 62} facing={i ? -1 : 1} profile={profile} saber="blue" />)}</>);
    for (const weapon of ["long", "staff"]) {
      const actors = container.querySelectorAll<HTMLElement>(`[data-guard="${weapon}"]`);
      expect(actors).toHaveLength(2);
      const period = (actor: HTMLElement) => actor.style.getPropertyValue("--guard-cycle");
      expect(period(actors[0])).toMatch(/ms$/);
      expect(period(actors[0])).toBe(period(actors[1]));
    }
    expect(container.querySelectorAll('[data-guard="staff"] [data-staff-hands="2"]')).toHaveLength(2);
    const move = { type: "move", t: 0, ms: 230 } as const;
    const attack = applyBoutEvent(startBoutView(), { ...move, steps: [6, 2], action: { attacker: "a", kind: "feint" } });
    rerender(draw(attack));
    expect(container.querySelector("[data-guard]")).toBeNull();
    rerender(draw(applyBoutEvent(attack, { ...move, steps: [0, 0], recovery: 1 })));
    expect(container.querySelector("[data-guard]")).toBeNull();
  });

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
    const layers = container.querySelector(".athlete-arms")!.children;
    expect(layers[0]).toHaveClass("is-far");
    expect(layers[1]).toHaveClass("athlete-torso");
    expect(layers[2]).toHaveClass("is-near");
    expect(layers[2].querySelector(".athlete-sleeve")).not.toBeNull();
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
