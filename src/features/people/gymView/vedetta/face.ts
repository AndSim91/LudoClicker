import { ease, pulse } from "../../sceneMotion";
import type { Brush } from "./brush";
import type { Pose, Projection } from "./pose";
import { mix, clamp, tau, cycle } from "./route";
const { cos, sin } = Math;
export function face(brush: Brush, { t, yaw, sniff, air: wind, look: interest }: Pose) {
  const { c, draw, dot, path, local, done, cluster } = brush;
  const blink = Math.max(
    ...[0.84, 2.38, 3.54, 5.75, 6.98, 7.24, 9.3, 11.27, 13.4, 15.92, 16.98, 18.3, 20.72, 22.94].map(
      (b) => pulse(b - 0.071, b, b + 0.023, b + 0.119, t),
    ),
  );
  const twitch = (t1: number) => pulse(t1 - 0.09, t1, t1 + 0.04, t1 + 0.21, t);
  const a =
    twitch(1.13) + twitch(4.23) + twitch(7.36) + twitch(12.54) + twitch(16.24) + twitch(21.83);
  const shift = 7.1 * (yaw - 1);
  for (const sign of [-1, 1]) {
    const i = sign === 1 ? 1 : 0;
    const earTwist = i ? twitch(1.26) + twitch(7.64) + twitch(16.39) + twitch(21.97) : a;
    const x = sign * 34;
    local(
      x,
      -26,
      sign *
        (0.39 * earTwist +
          0.27 * wind -
          0.075 * interest +
          0.034 * sin((18 * tau * t) / cycle + sign)),
    );
    c.translate(-x, 26);
    cluster(i ? ["rightEar", "rightInner", "rightEarRim"] : ["leftEar", "leftInner", "leftEarRim"]);
    done();
  }
  cluster(["head", "forehead"]);
  const cheek: Projection = (x, y) => [x + shift * (1 - ease(7, 51, Math.abs(x - 6))), y];
  const stripe: Projection = (x, y) => [x + shift * (1 - 0.82 * ease(13, 50, Math.abs(x - 6))), y];
  cluster(["cheeks", "chin"], cheek);
  cluster(["mask", "maskShade"], stripe);
  for (let i = 0; i < 2; i++) {
    const sign = i ? 1 : -1,
      ex = i ? 25 : -11.7,
      ey = i ? 6.4 : 7;
    const [x, y] = stripe(ex, ey);
    const gaze = 0.75 * (yaw - 0.55);
    const w = (i ? 5.6 : 6.1) + sign * (1 - yaw) * 0.25;
    local(x + gaze, y, -sign * 0.04, 1, 1);
    if (blink < 0.97) {
      c.save();
      c.scale(1, 1 - 0.94 * blink);
      dot(0, 0, w, w + 0.6, "#080f1c", "#0d192a", 1.7);
      draw(i ? "rightLid" : "leftLid", (u, v) => [u - ex, v - ey]);
      dot(i ? 1.2 : 1.75, -2.05, i ? 1.96 : 2.16, i ? 1.96 : 2.16, "#fff");
      done();
    }
    if (blink > 0.5) path("M-6 0 Q0 4 6 0", null, "#080f1c", 2.4);
    done();
  }
  local(shift * 1.27, 1.12 * sniff * sin(24 * t), 0);
  draw("snout");
  local(7, 20, 0, 1 + 0.07 * sniff * sin(24 * t));
  c.translate(-7, -20);
  cluster(["nose", "gloss"]);
  done();
  done();
  cluster(["leftRim1", "leftRim2", "rightRim1", "rightRim2"]);
}
export function tail(brush: Brush, { t, hip, facing: d, air, sit, sniff, walk }: Pose) {
  const { c, draw, cluster, done } = brush;
  const turn = Math.abs(d),
    s = d < 0 ? -1 : 1;
  if (turn < 0.1) return;
  const sway =
    0.23 * sin((t * tau * 9) / cycle + 0.2) - 0.14 * walk + 0.18 * sniff - 0.14 * sit - 0.24 * air;
  const place: Projection = (x, y) => {
    const u = clamp((88 - x) / 70),
      v = ease(0.1, 1, u);
    const tilt =
      sway * (0.42 + 0.58 * v) +
      0.14 * sin((t * tau * 14) / cycle - 2 * u + 0.8) * v +
      0.03 * walk * sin(t * 8 - u);
    const dx = x - 91,
      dy = y - 118;
    const w = ease(0.18, 0.79, turn);
    const foreshorten = mix(1, turn, w);
    const X = hip[0] * w + s * (dx * cos(tilt) - dy * sin(tilt)) * foreshorten;
    return [X * w, hip[1] + 6 + (dy * cos(tilt) + dx * sin(tilt)) * (0.5 + 0.5 * w) + (1 - w) * 9];
  };
  cluster(["tail", "bands"], place);
  c.save();
  c.globalAlpha = 0.34;
  draw("tailShade", place);
  done();
  cluster(["tailGold", "tailBlue"], place);
}
