import { fireEvent, render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { athleteProfile, FORM_MOTION } from "./athleteMotion";
import { LONG_HAND_OFFSET } from "./athleteEquipment";
import { POSES } from "./athletePoses";
import { HEAD_CUT, HEAD_Y } from "./headCut";
import { LessonAthlete } from "./LessonAthlete";
import { turn } from "./longSwordPose";

describe("Esercizi di spada lunga", () => {
  it.each([1, -1] as const)("in Forma 7 protende il busto e la mano libera sopra la lama bassa, verso %s", f => {
    const guard = POSES.stance(85, f, "guard", { form: 7 });
    const [x, y, tx, ty] = guard.blade;
    expect(guard.joined).toBe(false);
    expect(guard.arms[0][2]).toEqual([x, y]);
    expect(guard.guardLean).toBe(9 * f);
    expect((guard.head[0] - 85) * f).toBeGreaterThan(0);
    const [freeX, freeY] = guard.arms[1][2]!;
    expect((freeX - x) * f).toBeGreaterThan(0);
    expect(y - freeY).toBeGreaterThan(10);
    expect((tx - x) * f).toBeGreaterThan(0);
    expect(ty - y).toBeGreaterThan(20);
    const { angle, lift } = FORM_MOTION[7].guard;
    expect(turn([tx, ty], [85, 107], f * angle)[1] + lift).toBeLessThan(148);
    expect(POSES.stance(85, f, "attack", { form: 7 }).joined).toBe(true);
  });

  it.each([1, -1] as const)("in Forma 6 tiene entrambe le mani alla cintura e la punta sopra il terreno, verso %s", f => {
    const guard = POSES.stance(0, f, "guard", { form: 6 });
    expect(guard.joined).toBe(true);
    const [x, y, tx, ty] = guard.blade;
    const [bx, by] = guard.arms[1][2]!;
    expect(x * f).toBeGreaterThan(bx * f);
    expect(bx * f).toBeGreaterThan(0);
    expect(Math.abs((y + by) / 2 - 120)).toBeLessThan(1);
    expect(Math.hypot(x - bx, y - by)).toBeCloseTo(LONG_HAND_OFFSET);
    expect(ty).toBeGreaterThan(140);
    const { angle, lift } = FORM_MOTION[6].guard;
    expect(turn([tx, ty], [0, 107], f * angle)[1] + lift).toBeLessThan(148);
  });

  it("in Forma 6 lascia e riprende la seconda presa solo ai margini del rin inverso", () => {
    const guard = POSES.stance(0, 1, "guard", { form: 6 });
    for (const t of [0, HEAD_CUT[6].ms]) {
      const { shape, hand, tip } = POSES.headCut(6, t);
      expect(shape.joined).toBe(true);
      [...hand, ...tip].forEach((value, i) => expect(value).toBeCloseTo(guard.blade[i]));
      expect(shape.arms[1][2]).toEqual(guard.arms[1][2]);
    }
    let lowest = 0;
    for (let t = 0; t <= HEAD_CUT[6].ms; t += 10) lowest = Math.max(lowest, POSES.headCut(6, t).tip[1]);
    expect(lowest).toBeLessThan(148);
    for (const t of [400, 1500, HEAD_CUT[6].stop]) expect(POSES.headCut(6, t).shape.joined).toBe(false);
  });

  it("conserva la doppia presa in Forma 6 e separa il braccio libero in guardia di Forma 7", () => {
    const lesson = (form: 6 | 7) => <LessonAthlete profile={athleteProfile([], "a", `form-${form}`)}
      level={3} f={-1} x={80} delay={0} sample="long" color="blue" />;
    const { container, rerender } = render(lesson(6));
    const hands = () => container.querySelectorAll(".sport-hilt circle");
    expect(hands()).toHaveLength(2);
    fireEvent.animationIteration(container.querySelector("[data-lesson-cycle]")!);
    expect(hands()).toHaveLength(2);
    rerender(lesson(7));
    expect(container.querySelector(".guard-return-7 .sword-otherArm")).toBeTruthy();
    expect(container.querySelector(".guard-return-7 .sword-torso")).toBeTruthy();
    expect(container.querySelectorAll(".sport-light")).toHaveLength(1);
    expect(container.querySelectorAll(".athlete-sleeve")).toHaveLength(2);
    expect(container.querySelector(".athlete-free-arm")).toBeNull();
  });

  it.each([
    ["form-1", "head-cut"], ["form-3-long", "derived-guard"],
    ["form-4-long", "rin-cut"], ["form-6", "inverse-rin-cut"],
  ] as const)("alterna il nuovo esercizio e la sequenza precedente in %s", (course, name) => {
    const { container } = render(<LessonAthlete profile={athleteProfile([], "a", course)} level={3}
      f={-1} x={80} delay={.45} sample="long" color="blue" />);
    const actor = container.querySelector(".iscene-form")!;
    const cycle = () => actor.querySelector("[data-lesson-cycle]")!;
    const exercise = () => container.querySelector(`[data-technique="${name}"]`);
    expect(exercise()).toBeTruthy();
    expect(exercise()!.querySelectorAll(".sport-light.is-long")).toHaveLength(1);
    fireEvent.animationIteration(actor.querySelector(".sword-arm")!);
    expect(exercise()).toBeTruthy();
    fireEvent.animationIteration(cycle());
    expect(exercise()).toBeNull();
    expect(actor.querySelector(".iscene-arm")).toBeTruthy();
    fireEvent.animationIteration(cycle());
    expect(exercise()).toBeTruthy();
  });

  it("arresta entrambe le mani e la punta sulla linea della testa senza oltrepassarla", () => {
    const { stop, release } = HEAD_CUT[1];
    let lowest = 0;
    for (let t = 0; t <= release; t += 5) lowest = Math.max(lowest, POSES.headCut(1, t).tip[1]);
    expect(lowest).toBeCloseTo(HEAD_Y, 8);
    for (const t of [stop, release]) {
      const pose = POSES.headCut(1, t);
      expect(pose.angle).toBe(90);
      expect(pose.travel).toBeGreaterThan(0);
      for (const arm of pose.shape.arms) expect(turn(arm[2]!, [0, 127], pose.lean)[1]).toBeCloseTo(HEAD_Y);
    }
  });

  it("distingue il rin inverso dal rin dell'istruttore senza fermare il secondo giro", () => {
    for (const form of [4, 6] as const) {
      const pose = POSES.headCut(form, HEAD_CUT[form].stop);
      expect(pose.shape.joined).toBe(false);
      expect(pose.tip[1]).toBeCloseTo(HEAD_Y);
      expect(pose.angle).toBeGreaterThan(720);
    }
    const contact = (form: 4 | 6) => POSES.headCut(form, HEAD_CUT[form].stop).shape.arms[0][1][1];
    expect(contact(6)).toBeGreaterThan(contact(4));
    let min = Infinity;
    for (let t = 640; t < 2250; t += 10) {
      min = Math.min(min, POSES.headCut(6, t + 10).angle - POSES.headCut(6, t).angle);
    }
    expect(min).toBeGreaterThan(0);
    expect(POSES.headCut(6, 1850).hand[1]).toBeLessThan(POSES.headCut(4, 1850).hand[1]);
  });
});
