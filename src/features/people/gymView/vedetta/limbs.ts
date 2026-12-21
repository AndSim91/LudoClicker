import { ease } from "../../sceneMotion";
import { ink, type Brush } from "./brush";
import { mix, clamp } from "./route";
import { legs, spine, legRatio, type Projection, type Pose, type Paw } from "./pose";
const { sin, cos } = Math;
export function leg(
  brush: Brush,
  { paws, direction: direction, hold: offer, turnDepth: turnDepth }: Pose,
  i: number,
) {
  const { c, draw, path, local, done, cluster } = brush;
  const { jointX, jointY, footX, footY, foreleg, near, rise, angle } = paws[i];
  const { root, ref, end } = legs[i];
  const compression = Math.max(0, (end - spine) * legRatio - (footY - jointY));
  const shape: Projection = (x, y) => {
    const m = ease(0, end - spine - 8, y - spine);
    const bone = clamp((y - spine) / (end - spine));
    const flex = Math.sin(Math.PI * bone);
    const bend = (foreleg ? -0.38 : -0.56) * compression + (foreleg ? -8 * offer : 0);
    let X =
      mix(jointX + direction * (x - root), footX + direction * (x - ref), m) +
      flex * bend * direction;
    const flexY = mix(bone, m, 0.6);
    let Y = jointY + (y - spine) * legRatio + (footY - jointY - (end - spine) * legRatio) * flexY;
    if (turnDepth > 0.52) {
      const toward = ease(0.52, 1, turnDepth);
      const wide = (x - mix(root, ref, bone)) * (near ? 1 : 0.92);
      X = mix(X, mix(jointX, footX, bone) + direction * wide * (1 - 0.19 * toward), toward);
    }
    if (y > end - 16) {
      const a = ease(end - 16, end - 3, y) * (direction * rise * 0.026 + angle);
      const xx = X - footX,
        yy = Y - footY + 7;
      X = footX + xx * cos(a) - yy * sin(a);
      Y = footY - 7 + xx * sin(a) + yy * cos(a);
    }
    return [X, Y];
  };
  if (foreleg && turnDepth > 0.808) {
    c.save();
    const k = near ? -1 : 1;
    const elbow = mix(jointX, footX, 0.46) + k * 4;
    for (let i = 0; i < 2; i++) {
      c.beginPath();
      c.moveTo(jointX, jointY - 1);
      c.quadraticCurveTo(elbow, (jointY + footY) / 2, footX, footY - 9);
      c.lineWidth = i ? 18 : 25;
      c.strokeStyle = i ? "#23374e" : ink;
      c.stroke();
    }
    local(footX, footY);
    path("M-12-2Q-13-15-2-15Q13-16 12-4Q12 1 4 1L-8 1Q-11 0-12-2", "#23374e", ink, 3.8);
    path("M-3-7L-4-3M3-7L4-3", null, "#89b6d1", 2.2);
    done();
    local(jointX, jointY);
    path("M-10-9L-8 10L-5 8L0 14L3 10L8 13L10-6Z", "#576e87");
    done();
    done();
    return;
  }
  if (!near) {
    draw(foreleg ? "backFore" : "backHind", shape);
    return;
  }
  cluster(
    foreleg
      ? ["foreLeg", "shoulder", "frontToe1", "frontToe2", "frontLight"]
      : ["hindLeg", "thigh", "thighFur", "thighGlow", "hindToe1", "hindToe2", "hindLight"],
    shape,
  );
}
export function hands(brush: Brush, paw: Paw, side: number, held: number, pad: boolean) {
  const { c, path, local, done } = brush;
  const { jointX, jointY, footX, footY } = paw;
  const x = footX,
    y = footY - 7;
  const mx = mix(jointX, x, 0.45) + side * 9 - 6 * (1 - held),
    my = mix(jointY, y, 0.52) + 7;
  if (!pad) {
    for (let i = 0; i < 2; i++) {
      c.beginPath();
      c.moveTo(jointX, jointY - 1);
      c.quadraticCurveTo(mx, my, x, y);
      c.lineWidth = i ? 18 : 25;
      c.strokeStyle = i ? "#23374e" : "#0a152a";
      c.stroke();
    }
    return;
  }
  local(x, y, side * -0.38, side, 1);
  path("M-11-3Q-11-11-1-11L6-8Q12-4 9 2Q5 11-2 10Q-9 10-11-3Z", "#21354f", "#0a152a", 3.3);
  path("M-8-4L-3-5M-9 2L-4 1", null, "#94bcd1", 2.4);
  done();
}
export function frontal(brush: Brush, amount: number) {
  const { c, path, done } = brush;
  if (amount <= 0) return;
  c.save();
  c.globalAlpha = amount;

  path(
    "M-42-10Q-42-36 1-39Q40-35 42-10L39 17L25 29L22 25L8 33L3 29L-8 33L-23 27L-30 30Z",
    "#8194a1",
    ink,
    3.1,
  );
  path("M-32-14H33L28 17L23 13L20 26L14 22L2 36L-15 24L-21 27L-24 13L-31 16Z", "#ccd6d2");
  path("M-32-18L29-18L24 15L17 11L11 19L5 16L-2 26L-14 14L-22 19Z", "#fff1d2");
  done();
}
