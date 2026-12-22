import { poseArms, type MotionForm } from "./athleteMotion";
import type { FigurePose, Point } from "./athleteShape";
import type { Footwork } from "./WalkingTrousers";

export const rad = Math.PI / 180;
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const blend = (a: Point, b: Point, t: number): Point => [mix(a[0], b[0], t), mix(a[1], b[1], t)];

export function turn([x, y]: Point, [cx, cy]: Point, angle: number): Point {
  const c = Math.cos(angle * rad), s = Math.sin(angle * rad);
  return [cx + (x - cx) * c - (y - cy) * s, cy + (x - cx) * s + (y - cy) * c];
}

export function endpoint([x, y]: Point, angle: number, length: number): Point {
  return [x + length * Math.sin(angle * rad), y - length * Math.cos(angle * rad)];
}

export interface SwordPose {
  behind?: boolean;
  shape: FigurePose & { blade: [number, number, number, number] };
  feet: Footwork;
  travel: number;
  lean: number;
  angle: number;
  extent: number;
  hand: Point;
  tip: Point;
}

// La traiettoria è relativa alla posizione iniziale. Si tolgono passo e
// inclinazione per disegnare le due prese nello spazio del busto.
export function longGrip(form: MotionForm, joined: boolean, hand: Point, angle: number, extent: number, travel: number, lean: number) {
  const wrist = turn([hand[0] - travel, hand[1]], [0, 127], -lean);
  const end = endpoint(wrist, angle - lean, extent);
  const blade: SwordPose["shape"]["blade"] = [...wrist, ...end];
  return { blade, arms: poseArms(0, 1, form, wrist, end, joined), tip: endpoint(hand, angle, extent) };
}
