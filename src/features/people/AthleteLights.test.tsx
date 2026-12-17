import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Fighter, GymActor } from "./GymPair";
import { LessonAthlete } from "./LessonAthlete";
import { athleteProfile } from "./athleteMotion";
import { SportLight } from "./AthleteLights";
import { POSES } from "./athletePoses";
import { LIGHT_LENGTH } from "./athleteEquipment";

describe("Luci degli atleti", () => {
  for (const [branch, kind, count, length] of [
    ["long", "long", 1, 35.5],
    ["staff", "staff", 2, 24],
    ["double", "dual", 2, 22.5],
  ] as const) {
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
