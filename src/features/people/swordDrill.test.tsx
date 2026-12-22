import { fireEvent, render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { athleteProfile } from "./athleteMotion";
import { LONG_HAND_OFFSET } from "./athleteEquipment";
import { POSES } from "./athletePoses";
import { HEAD_CUT, HEAD_Y } from "./headCut";
import { LessonAthlete } from "./LessonAthlete";
import { turn } from "./longSwordPose";

describe("Esercizi di spada lunga", () => {
  it.each([1, -1] as const)("in Forma 7 piega il busto verso %s senza abbassare la punta rispetto alla 5", f => {
    const { blade: [x, y, tx, ty] } = POSES.stance(85, f, "guard", { form: 5 });
    const guard = POSES.stance(85, f, "guard", { form: 7 });
    const [a, b, c, d] = guard.blade;
    expect(guard.joined).toBe(true);
    expect(guard.lean).toBe(15 * f);
    expect((guard.head[0] - 85) * f).toBeGreaterThan(7);
    expect((a - x) * f).toBeGreaterThan(0);
    expect(c - a).toBeCloseTo(tx - x);
    expect(d - b).toBeCloseTo(ty - y);
    const [rearX, rearY] = guard.arms[1][2]!;
    expect(Math.hypot(rearX - a, rearY - b)).toBeCloseTo(LONG_HAND_OFFSET);
    expect((c - a) * (rearY - b)).toBeCloseTo((d - b) * (rearX - a));
  });

  it("a lezione impugna una sola spada, con una mano in Forma 6 e due in Forma 7", () => {
    const lesson = (form: 6 | 7) => <LessonAthlete profile={athleteProfile([], "a", `form-${form}`)}
      level={3} f={-1} x={80} delay={0} sample="long" color="blue" />;
    const { container, rerender } = render(lesson(6));
    const hands = () => container.querySelectorAll(".sport-hilt circle");
    expect(hands()).toHaveLength(1);
    fireEvent.animationIteration(container.querySelector("[data-lesson-cycle]")!);
    expect(hands()).toHaveLength(1);
    rerender(lesson(7));
    expect(hands()).toHaveLength(2);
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
