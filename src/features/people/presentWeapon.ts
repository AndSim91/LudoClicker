import { LIGHT_LENGTH, specialty, type SceneWeapon } from "./athleteEquipment";
import type { AthleteProfile } from "./athleteMotion";
import { athletePose, type Arm, type Point, type FigurePose } from "./athleteShape";
import { raiseBlade } from "./raiseBlade";
import { raiseWalkingBlade } from "./raiseWalkingBlade";
import type { walkForward } from "./walkForward";

// Le due spade si aprono ai lati. Per il bastone entrambe le mani convergono
// sulla stessa impugnatura. La scena decide solo quando iniziare il gesto.
export function presentWeapon(
  step: ReturnType<typeof walkForward>,
  profile: AthleteProfile,
  lift: number,
): {
  pose: FigurePose;
  lights: { kind: SceneWeapon; hand: Point; angle: number }[];
} {
  const { form, branch } = profile;
  const kind = specialty(branch) ?? "long";
  const { shape } = step;
  if (kind === "long") {
    const { pose, hand, angle } = raiseWalkingBlade(step, form, lift, 0, shape.arms[1], "vertical");
    return { pose, lights: [{ kind, hand, angle }] };
  }
  const mix = (from: number, to: number) => from + lift * (to - from);
  function armTo(index: number, target: Arm, sign = 1): [Point, Point, Point] {
    const arm = shape.arms[index];
    function point(i: number): Point {
      const a = arm[i] ?? arm[1],
        b = target[i] ?? target[1];
      return [mix(a[0], b[0] * sign), mix(a[1], b[1])];
    }
    return [point(0), point(1), point(2)];
  }
  if (kind === "dual") {
    const raised = raiseBlade(form, 6, -14, 13, shape.arms[1], "single");
    const arms = [armTo(0, raised.arms[0]), armTo(1, raised.arms[0], -1)];
    const lights = arms.map((arm, i) => ({ kind, hand: arm[2], angle: (i ? -1 : 1) * mix(83, 14) }));
    return { pose: { ...shape, arms, frontal: true }, lights };
  }
  const center: Point = [12.5, 113.3];
  const rad = (-5 * Math.PI) / 180;
  const guard = athletePose(0, 1, "guard", {
    form,
    special: kind,
    hand: center,
    tip: { x: center[0] + LIGHT_LENGTH.staff * Math.sin(rad), y: center[1] - LIGHT_LENGTH.staff * Math.cos(rad) },
  });
  const arms = guard.arms.map((arm, i) => armTo(i, arm));
  const joined = lift > 0.96;
  const pose = { ...shape, arms, frontal: true, joined, staffCenter: joined ? center : undefined };
  const hand: Point = [mix(arms[0][2][0], center[0]), mix(arms[0][2][1], center[1])];
  return { pose, lights: [{ kind, hand, angle: mix(51, -5) }] };
}
