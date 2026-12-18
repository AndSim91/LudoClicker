import type { MotionForm } from "./athleteMotion";
import type { Arm, FigurePose, Point } from "./athleteShape";
import { raiseBlade } from "./raiseBlade";
import type { walkForward } from "./walkForward";

// Nella presentazione verticale la seconda mano raggiunge l'elsa secondo
// la Forma. Nell'esultanza rimane invece libera lungo il fianco.
export function raiseWalkingBlade(stride: ReturnType<typeof walkForward>, form: MotionForm, gather: number, lift: number, free: Arm, variant: "victory" | "vertical" = "victory") {
  const vertical = variant === "vertical";
  const { shape, swing } = stride;
  const salute = vertical ? raiseBlade(form, 12, -15, 8.5, free)
    : raiseBlade(form, 17 + 112 * lift, -9 - 47 * lift, 62 - 36 * lift, free, "single");
  const mix = (a: number, b: number) => a + (b - a) * gather;
  const point = (a: Point, b: Point): Point => [mix(a[0], b[0]), mix(a[1], b[1])];
  const arms = shape.arms.map((arm, i): [Point, Point, Point] => {
    const target = salute.arms[i];
    return [point(arm[0], target[0]), point(arm[1], target[1]), point(arm[2] ?? arm[1], target[2] ?? target[1])];
  });
  const pose: FigurePose = {
    ...shape, arms, head: [shape.head[0] + .4 * gather, shape.head[1] - .55 * lift],
  };
  if (vertical) {
    pose.joined = salute.joined && gather > .96;
    pose.frontal = !pose.joined;
    return { pose, hand: arms[0][2], angle: mix(85.5, salute.angle) };
  }
  return { pose, hand: arms[0][2], angle: mix(110 - 14 * swing, salute.angle) };
}
