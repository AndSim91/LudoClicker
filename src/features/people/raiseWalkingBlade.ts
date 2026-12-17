import type { MotionForm } from "./athleteMotion";
import type { Arm, FigurePose, Point } from "./athleteShape";
import { raiseBlade } from "./raiseBlade";
import type { walkForward } from "./walkForward";

// L'elsa accompagna il passo, si raccoglie e poi sale in segno di vittoria.
// In questo gesto di festa la mano libera rimane lungo il fianco in ogni Forma.
export function raiseWalkingBlade(stride: ReturnType<typeof walkForward>, form: MotionForm, gather: number, lift: number, free: Arm) {
  const { shape, swing } = stride;
  const salute = raiseBlade(form, 17 + 112 * lift, -9 - 47 * lift, 62 - 36 * lift, free, "single");
  const mix = (a: number, b: number) => a + (b - a) * gather;
  const point = (a: Point, b: Point): Point => [mix(a[0], b[0]), mix(a[1], b[1])];
  const arms = shape.arms.map((arm, i): [Point, Point, Point] => {
    const target = salute.arms[i];
    return [point(arm[0], target[0]), point(arm[1], target[1]), point(arm[2] ?? arm[1], target[2] ?? target[1])];
  });
  const pose: FigurePose = {
    ...shape, arms, head: [shape.head[0] + .4 * gather, shape.head[1] - .55 * lift],
  };
  return { pose, hand: arms[0][2], angle: mix(110 - 14 * swing, salute.angle) };
}
