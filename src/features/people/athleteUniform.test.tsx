import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { GYM_SABER_COLORS } from "../../content/gymStages";
import { TappaOneArt } from "../moments/TappaOneArt";
import { athleteUniform, TUNICS } from "./athleteUniform";
import { LOSE_BODIES, WIN_BODIES, bodyShape } from "./fighterBodies";
import { Fighter } from "./GymPair";
import { AthleteHead } from "./AthleteHair";

describe("Divise LudoSport", () => {
  it("distingue il corso in svolgimento dalle Forme già conseguite, anche senza Corso X", () => {
    expect(athleteUniform([], "a")).toBe("novice");
    expect(athleteUniform(["form-1"], "a")).toBe("novice");
    for (const course of ["course-x", "form-2", "course-y"] as const) {
      expect(athleteUniform(["form-1"], "a", course)).toBe("initiate");
    }
    expect(athleteUniform(["course-x"], "a")).toBe("initiate");
    expect(athleteUniform(["form-2"], "a", "course-y")).toBe("initiate");
    const color = athleteUniform(["form-1", "form-2", "course-y"], "a");
    expect(TUNICS).toContain(color);
    expect(athleteUniform(["form-4-staff"], "a")).toBe(color);
    expect(athleteUniform(["course-y"], "a", "agonist-course")).toBe(color);
  });

  it("aggiorna posizione e acconciatura quando cambiano indipendentemente", () => {
    const head = (x: number, hair: "crew" | "short", facing: 1 | -1 = 1) =>
      <svg><AthleteHead at={[x, 96]} facing={facing} hair={hair} uniform="novice" /></svg>;
    const view = render(head(100, "crew"));
    const circle = () => view.container.querySelector("circle")!;
    expect(circle()).toHaveAttribute("cx", "100");
    view.rerender(head(102, "crew"));
    expect(circle()).toHaveAttribute("cx", "102");
    view.rerender(head(102, "short"));
    expect(view.container.querySelector(".athlete-head g")).toHaveAttribute("transform", "translate(102 0) scale(1 1)");
    view.rerender(head(102, "short", -1));
    expect(view.container.querySelector(".athlete-head g")).toHaveAttribute("transform", "translate(102 0) scale(-1 1)");
  });

  it("mantiene testa e mano nelle coordinate del motore nelle sei pose finali", () => {
    for (const body of [...WIN_BODIES, ...LOSE_BODIES]) {
      const pose = bodyShape(body, 137, -1);
      const view = render(<svg><Fighter x={137} facing={-1} saber="#ffb521" body={body} profile={{ uniform: "initiate", form: 2 }} /></svg>);
      const head = view.container.querySelector(".athlete-figure circle[r='7']");
      expect(head).toHaveAttribute("cx", String(pose.head[0]));
      expect(head).toHaveAttribute("cy", String(pose.head[1]));
      const weapon = view.container.querySelector(".sport-light.is-long")!;
      expect(weapon.getAttribute("transform")).toContain(`translate(${pose.blade[0]} ${pose.blade[1]})`);
      expect(weapon.querySelector(".sport-hilt")).not.toBeNull();
      expect(!!weapon.querySelector(".sport-glow")).toBe(!pose.off);
      view.unmount();
    }
  });

  it("usa gli stessi Novizi nel duello, sul podio e nel pubblico, e i due giudici della palestra", () => {
    const view = render(<TappaOneArt still={false} />);
    expect(view.container.querySelectorAll('.t1-match .gym-fighter [data-uniform="novice"]')).toHaveLength(2);
    expect(view.container.querySelectorAll('.t1-match [data-joined="true"] .athlete-hand')).toHaveLength(4);
    expect(view.container.querySelector(".t1-match .athlete-free-arm")).toBeNull();
    expect(view.container.querySelectorAll(".t1-judge .judge-uniform")).toHaveLength(2);
    expect(view.container.querySelectorAll(".t1-crowd .athlete-hand")).toHaveLength(8);
    const blue = `.sport-light.is-long[color="${GYM_SABER_COLORS.common}"] .sport-glow`;
    expect(view.container.querySelectorAll(`.t1-match ${blue}`)).toHaveLength(2);
    expect(view.container.querySelectorAll(`.t1-land ${blue}`)).toHaveLength(3);
    view.rerender(<TappaOneArt still />);
    expect(view.container.querySelector(".t1-match")).toBeNull();
    expect(view.container.querySelector('.t1-showcase [data-prize="school"]')).toBeInTheDocument();
    expect(view.container.querySelector(".t1-print")).toHaveTextContent("Il nostro primo podio");
    expect(view.container.querySelectorAll(`.t1-print ${blue}`)).toHaveLength(3);
    expect(view.container.querySelectorAll('.t1-land .gym-fighter [data-uniform="novice"]')).toHaveLength(3);
    for (const side of ["left", "right"]) {
      const crowd = view.container.querySelector(`.t1-crowd.is-${side}`)!;
      expect(crowd.querySelectorAll('.athlete-figure [data-uniform="novice"]')).toHaveLength(2);
      const spectator = crowd.querySelector('[data-gender="female"]')!;
      expect(spectator.querySelector(".athlete-nape .athlete-mane")).toBeInTheDocument();
      expect(spectator.querySelector(".athlete-head path")).toBeInTheDocument();
      expect(crowd.querySelector("image, .sport-light")).toBeNull();
    }
    view.unmount();
  });
});
