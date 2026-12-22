import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { BLACK_BLADE, RAINBOW_BLADE, RAINBOW_STOPS } from "../../content/athleteLooks";
import { Fighter, GymActor } from "./GymPair";
import { LessonAthlete } from "./LessonAthlete";
import { athleteProfile } from "./athleteMotion";
import { BladeScale, SportLight } from "./AthleteLights";
import { POSES } from "./athletePoses";
import { LIGHT_LENGTH, LIGHT_WIDTH, WHITE_BLADE } from "./athleteEquipment";

describe("Luci degli atleti", () => {
  it("aggiorna prospettiva, presa e colore anche dopo uno spostamento del polso", () => {
    const draw = (x: number, scale: number, color = "blue", twoHands = false) => (
      <svg><BladeScale scale={scale}>
        <SportLight kind="staff" x={x} y={80} angle={x} color={color} twoHands={twoHands} />
      </BladeScale></svg>
    );
    const { container, rerender } = render(draw(0, 1));
    const light = container.querySelector(".sport-light")!;
    const initial = light.innerHTML;
    rerender(draw(24, 1));
    expect(light).toHaveAttribute("transform", "translate(24 80) rotate(24)");
    expect(light.innerHTML).toEqual(initial);
    rerender(draw(24, .5));
    for (const halo of light.querySelectorAll(".sport-glow path:first-child")) {
      expect(halo).toHaveAttribute("stroke-width", String(2 * LIGHT_WIDTH.halo));
    }
    rerender(draw(24, .5, BLACK_BLADE, true));
    expect(light.querySelectorAll(".athlete-hand")).toHaveLength(2);
    expect(light.querySelector(".sport-glow path:last-child")).toHaveAttribute("stroke", BLACK_BLADE);
  });

  for (const [branch, kind, count, length] of [
    ["long", "long", 1, 35.5],
    ["staff", "staff", 2, 24],
    ["double", "dual", 2, 22.5],
  ] as const) {
    it(`mantiene l'elsa scelta su ogni arma in palestra, duello e lezione per ${kind}`, () => {
      const profile = { ...athleteProfile([`form-3-${branch}`], "a"), hilt: "meridiana" as const };
      const props = { profile, x: 80, facing: -1 as const, saber: RAINBOW_BLADE };
      const { container } = render(<>
        <GymActor {...props} />
        <svg><Fighter {...props} pose="attack" /></svg>
        <LessonAthlete profile={profile} sample={kind} level={3} x={80} f={1} delay={0} color={props.saber} />
      </>);
      expect(container.querySelectorAll('.sport-hilt[data-hilt="meridiana"]')).toHaveLength(kind === "dual" ? 6 : 3);
      expect(container.querySelectorAll(".sport-glow")).toHaveLength(count * 3);
      const ids = Array.from(container.querySelectorAll(".sport-hilt linearGradient"), gradient => gradient.id);
      expect(ids.length).toBeGreaterThan(0);
      expect(new Set(ids).size).toBe(ids.length);
    });

    it(`conserva larghezza, lunghezza di ogni lama ed elsa in tutte le pose per ${kind}`, () => {
      const profile = athleteProfile([`form-3-${branch}`], "a");
      for (const facing of [-1, 1] as const) {
        const [x, y, tx, ty] = POSES.walk(80, facing, profile, true).blade;
        expect(Math.hypot(tx - x, ty - y)).toBeCloseTo(LIGHT_LENGTH[kind]);
        expect(ty).toBe(140);
      }
      const props = { profile, x: 80, facing: -1 as const, saber: "#55ddff" };
      const { container } = render(<>
        <GymActor {...props} />
        <svg><Fighter {...props} /><Fighter {...props} pose="attack" /></svg>
        <LessonAthlete profile={profile} sample={kind} level={3} x={80} f={1} delay={0} color={props.saber} />
      </>);
      const beams = container.querySelectorAll(`.is-${kind} .sport-glow`);
      expect(beams).toHaveLength(count * 4);
      expect(container.querySelectorAll(`.is-${kind} .sport-hilt`)).toHaveLength(kind === "dual" ? 8 : 4);
      for (const beam of beams) {
        const parts = Array.from(beam.querySelectorAll("path"));
        expect(parts.map((part) => Number(part.getAttribute("stroke-width")))).toEqual([7.5, 3.7, 1.55]);
        const [start, end] = parts[1].getAttribute("d")!.slice(3).split("V").map(Number);
        expect(start - end).toBe(length);
        expect(parts.every((part) => part.getAttribute("d") === parts[1].getAttribute("d"))).toBe(true);
      }
    });
  }

  it("mantiene lo spessore di ogni lama alla stessa scala della scena, anche fra file diverse", () => {
    const reference = 1.1;
    for (const [branch, scale, count] of [["long", .905, 1], ["staff", 1.155, 2], ["double", .86, 2]] as const) {
      const profile = athleteProfile([`form-3-${branch}`], "b");
      const { container } = render(<svg>
        <g transform={`scale(${scale})`}>
          <BladeScale scale={scale} reference={reference}>
            <Fighter x={0} facing={1} saber="#55ddff" profile={profile} />
          </BladeScale>
        </g>
      </svg>);
      const blades = container.querySelectorAll(".sport-glow");
      expect(blades).toHaveLength(count);
      for (const blade of blades) {
        const parts = blade.querySelectorAll("path");
        [LIGHT_WIDTH.halo, LIGHT_WIDTH.color, LIGHT_WIDTH.core].forEach((width, index) => {
          expect(Number(parts[index].getAttribute("stroke-width")) * scale).toBeCloseTo(width * reference);
        });
      }
    }
  });

  it("mantiene il nucleo nero con bordo bianco su tutte le armi", () => {
    for (const [branch, count] of [["long", 1], ["staff", 2], ["double", 2]] as const) {
      const profile = athleteProfile([`form-3-${branch}`], "a");
      const { container } = render(<svg><Fighter x={0} facing={1} saber={BLACK_BLADE} profile={profile} /></svg>);
      const lights = container.querySelectorAll(".sport-glow");
      expect(lights).toHaveLength(count);
      for (const light of lights) {
        expect(Array.from(light.children, path => path.getAttribute("stroke"))).toEqual(["#fff", "#fff", BLACK_BLADE]);
      }
    }
  });

  it("stende lo spettro dall'elsa alla punta su ogni lama, anche con più armi nella stessa scena", () => {
    const { container } = render(<svg>
      <SportLight kind="long" x={0} y={0} angle={0} color={RAINBOW_BLADE} extent={19} />
      <Fighter x={40} facing={1} saber={RAINBOW_BLADE} profile={athleteProfile(["form-3-staff"], "a")} />
      <Fighter x={80} facing={-1} saber={RAINBOW_BLADE} profile={athleteProfile(["form-3-double"], "b")} />
    </svg>);
    const blades = container.querySelectorAll(".sport-glow");
    expect(blades).toHaveLength(5);
    const ids = new Set<string>();
    for (const blade of blades) {
      const gradient = blade.querySelector("linearGradient")!;
      ids.add(gradient.id);
      expect(gradient).toHaveAttribute("gradientUnits", "userSpaceOnUse");
      expect(Array.from(gradient.children, stop => stop.getAttribute("stop-color"))).toEqual(RAINBOW_STOPS);
      const [halo, edge, core] = blade.querySelectorAll("path");
      expect(core).toHaveAttribute("d", `M0 ${gradient.getAttribute("y1")}V${gradient.getAttribute("y2")}`);
      expect(halo).toHaveAttribute("stroke", `url(#${gradient.id})`);
      expect(edge).toHaveAttribute("stroke", "#fff");
      expect(core).toHaveAttribute("stroke", `url(#${gradient.id})`);
    }
    expect(ids.size).toBe(blades.length);
  });

  it("sfuma l'alone bianco e separa il nucleo dal bordo senza allargare la lama", () => {
    const { container } = render(<svg>
      <SportLight kind="long" x={0} y={0} angle={0} color={WHITE_BLADE} />
      <SportLight kind="long" x={20} y={0} angle={0} color="#6fb6ff" />
    </svg>);
    const [white, blue] = container.querySelectorAll(".sport-glow");
    const widths = (glow: Element) => Array.from(glow.children, part => part.getAttribute("stroke-width"));
    expect(widths(white)).toEqual(widths(blue));
    const [halo, edge, core] = white.querySelectorAll("path");
    expect(halo.style.filter).toContain("blur(");
    expect(halo.getAttribute("stroke")).toContain(WHITE_BLADE);
    expect(edge.getAttribute("stroke")).not.toBe(WHITE_BLADE);
    expect(core).toHaveAttribute("stroke", "#fff");
  });

  it("esulta con il bastone sopra la testa o le due spade a braccia aperte", () => {
    for (const facing of [-1, 1] as const) {
      const staff = POSES.result("win-sky", 80, facing, "staff");
      expect(staff.joined).toBe(true);
      expect(staff.blade[1]).toBe(staff.blade[3]);
      expect(staff.blade[1]).toBeLessThan(staff.head[1] - 7);
      const dual = POSES.result("win-sky", 80, facing, "dual");
      expect(Math.abs(dual.arms[0][2]![0] - dual.arms[1][2]![0])).toBeGreaterThan(20);
    }
  });

  it("lascia l'elsa senza mani sulle armi disarmate", () => {
    const { container } = render(<svg>
      {(["long", "staff", "dual"] as const).map((kind) =>
        <SportLight key={kind} kind={kind} color="blue" x={0} y={0} angle={0} held={false} />)}
    </svg>);
    expect(container.querySelectorAll(".sport-hilt rect:first-child")).toHaveLength(3);
    expect(container.querySelector(".sport-hilt circle")).toBeNull();
  });
});
