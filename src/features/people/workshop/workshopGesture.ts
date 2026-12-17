import { POSES } from "../athletePoses";
import type { Point } from "../athleteShape";
import { ease, pulse as bell } from "../sceneMotion";
import type { WorkshopSetup } from "./workshopModel";

const { sin, cos, abs, pow, PI, min } = Math;
const tau = 2 * PI;
const clip = (x: number) => Math.max(0, Math.min(1, x));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const hand = ([x, y]: Point): Point => [(x - 513) / 1.09, (y - 257) / 1.09];

// Il lavoro accumulato sceglie la fase. Il ciclo locale ripete solo il gesto di quella fase.
const repairRanges = {
  open: [0.02, 0.315],
  battery: [0.31, 0.555],
  solder: [0.545, 0.695],
  test: [0.7, 0.94],
} as const;

export function workshopGesture(
  { task, phase }: Pick<WorkshopSetup, "task" | "phase">,
  seconds: number,
) {
  const wear = task === "wear",
    broken = task === "sword",
    prep = task === "prepare";
  const idle = !wear && !broken && !prep;
  const [start, end] = repairRanges[phase];
  const u = broken ? lerp(start, end, 0.5 - 0.5 * cos((seconds * tau) / 3)) : (seconds % 7.6) / 7.6;
  const t = u * 7.6;
  const b = sin(u * tau * 2);
  const lean = broken
    ? bell(0.04, 0.18, 0.55, 0.69, u)
    : wear
      ? bell(0.08, 0.26, 0.56, 0.71, u)
      : prep
        ? bell(0.03, 0.25, 0.7, 0.95, u)
        : 0;
  const sip = task === "waiting" ? bell(0.19, 0.42, 0.55, 0.79, u) : 0;
  const rest = idle
    ? 0.51 + 0.19 * sin(t * 0.83) + 0.39 * sip
    : 0.42 * bell(0.65, 0.77, 0.9, 0.99, u);
  const test = bell(0.58, 0.73, 0.92, 1, u);

  const shake = sin(31 * t) * lean;

  let near: Point, far: Point;
  let light = 0,
    spark = 0,
    charge = 0,
    glint = 0,
    plate = 0,
    bat: Point = [673, 199],
    toolAngle = 0,
    toolOpacity = 0,
    batteryOpacity = 0;
  let cup = [987, 173, 0],
    tip: Point = [0, 0];
  const reset = 1 - ease(0.945, 1, u);
  if (idle) {
    const tap = bell(0.21, 0.41, 0.53, 0.76, u);
    const tilt = bell(0.38, 0.47, 0.56, 0.67, u);
    far = task === "full" ? [648 + 12 * tap, 159 + 3 * tap] : [648 + 6 * tap, 196 - 4 * tap];
    if (task === "waiting") {
      const mx = 607 - 41 * sip,
        my = 174 - 75 * sip;
      cup = [mx, my, -18 * tilt];
      near = [mx + 26 + 3 * tilt, my + 13 - 8 * tilt];
    } else {
      near = [lerp(602, 555 + 3 * b, tap) + 5 * sin(tap * PI), lerp(207, 85 + 3 * b, tap)];
    }
  } else if (wear) {
    const sweep = bell(0.09, 0.17, 0.55, 0.659, u);
    const polish = 0.5 - 0.5 * cos(tau * 4 * clip((u - 0.115) / 0.5));
    const hv = sin(12 * Math.PI * u) * sweep;
    near = [626 + 6 * sweep, 201 - 4 * sweep];
    far = [670 + 39 * polish * sweep, 174 + 3 * hv + 15 * test];
    toolAngle = -7 + 13 * hv;
    plate = sweep;
    light = (0.11 + 0.13 * abs(b)) * (1 - sweep) + ease(0.658, 0.79, u) * reset;
    glint = bell(0.37, 0.48, 0.86, 0.97, u);
  } else if (broken) {
    const driver = bell(0.084, 0.153, 0.285, 0.331, u) + bell(0.53, 0.583, 0.66, 0.706, u);
    const drive = sin(t * 19) * driver;
    toolAngle = 55 + drive * 8;
    const px = 662 + 3 * drive,
      py = 193 + 2 * shake;
    near = [
      lerp(613, px - cos((toolAngle * PI) / 180) * 51, driver),
      lerp(204, py - sin((toolAngle * PI) / 180) * 51, driver),
    ];
    toolOpacity = driver;
    const change = bell(0.303, 0.36, 0.51, 0.575, u);
    const lift =
      bell(0.31, 0.381, 0.465, 0.565, u) * (1 - 0.68 * bell(0.381, 0.419, 0.443, 0.48, u));
    const transfer = bell(0.347, 0.422, 0.452, 0.51, u);
    const grip = bell(0.27, 0.341, 0.534, 0.606, u);
    bat = [679 + 29 * transfer, 200 - 67 * lift];
    charge = ease(0.421, 0.441, u);
    far = [lerp(685, bat[0] + 2, grip), lerp(190, bat[1] - 13, grip)];
    batteryOpacity = change * (1 - bell(0.407, 0.42, 0.44, 0.454, u));
    const cycle = (seconds * 4.8) % 1;
    spark = driver > 0.92 && u > 0.56 && u < 0.671 ? cycle : 0;
    if (u > 0.172 && u < 0.241) spark = cycle;
    tip = [px, py];
    light =
      u < 0.113 ? 0.16 + 0.25 * pow(0.5 + 0.5 * sin(t * 21), 3) : ease(0.706, 0.819, u) * reset;
    glint = bell(0.748, 0.79, 0.92, 0.99, u);
  } else {
    const cycle = clip((u - 0.053) / 0.78) * 3;
    const k = min(2, Math.floor(cycle)),
      f = cycle - k;
    const lift = sin(PI * f);
    const pickup = bell(0, 0.1, 0.79, 1, f);
    bat = [lerp(624, 650 + 26 * k, ease(0.08, 0.94, f)), 177 - 47 * lift];
    near = [607 + 19 * lift, 200 - 18 * lift];
    far = [lerp(646, bat[0] - 2, pickup), lerp(192, bat[1] - 13, pickup)];
    batteryOpacity = bell(0, 0.1, 0.79, 0.94, f);
    charge = ease(0.18, 0.62, f);
  }

  const nod = idle
    ? -1 + 5 * sin(PI * u * 2) - 4 * sip
    : 5 * lean + 2 * b + shake * 0.75 + 7 * test;
  const pose = POSES.workAtDesk({
    breath: b,
    sway: cos(u * tau),
    lean,
    nod,
    reach: lean,
    follow: rest,
    near: hand(near),
    far: hand(far),
  });
  const on = clip(light);
  const fault = broken && u < 0.56;
  const status = fault ? "#ff4838" : idle ? "#78bbcc" : prep || on > 0.72 ? "#59ffb6" : "#ffbb40";
  const needle = idle
    ? -35
    : prep
      ? -7 + 31 * charge
      : fault
        ? -33 + 8 * sin(t * 9)
        : -8 + 47 * on + 4 * b;
  return {
    pose,
    u,
    idle,
    fault,
    near,
    far,
    on,
    spark,
    charge,
    glint,
    plate,
    toolAngle,
    toolOpacity,
    bat,
    batteryOpacity,
    cup,
    tip,
    status,
    needle,
  };
}
