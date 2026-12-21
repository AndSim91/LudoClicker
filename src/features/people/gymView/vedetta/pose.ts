import { ease, pulse as windowPulse } from "../../sceneMotion";
import { cycle, tau, mix, clamp, travel, ground, rock } from "./route";
const { sin, cos } = Math;
export type Projection = (x: number, y: number) => [number, number];
// Scala del personaggio nel porto. Le zampe sono più corte del 12,5% rispetto al disegno.
export const scale = 0.43,
  legRatio = 0.875,
  spine = 113;
const pawHeight = spine + (175 - spine) * legRatio;

// Posteriore e anteriore vicine, poi la coppia sul lato opposto.
export const legs = [
  { root: 92, home: 88, ref: 89, end: 175 },
  { root: 147, home: 151, ref: 153, end: 175 },
  { root: 96, home: 108, ref: 107, end: 166 },
  { root: 173, home: 181, ref: 182, end: 165 },
];

export function vedettaPose(seconds: number) {
  const t = seconds % cycle;
  const at = (a: number, b: number) => ease(a, b, t),
    pulse = (a: number, b: number, f: number, g: number) => windowPulse(a, b, f, g, t);
  const { x, walk, steps, air, lift, flight, phase, brace, launch } = travel(t);
  const turn = at(8.82, 9.78) - at(16.76, 17.78),
    facing = cos(Math.PI * turn),
    side = Math.abs(facing),
    direction = facing < 0 ? -1 : 1,
    turnDepth = sin(Math.PI * turn);
  const sit = pulse(5.36, 6.21, 7.96, 8.68);
  const hold = pulse(5.17, 5.93, 8.08, 8.71);
  const sniff =
    pulse(0.65, 1.02, 1.27, 1.78) +
    pulse(3.84, 4.59, 5.19, 5.78) +
    pulse(15.05, 15.59, 16.14, 16.64) +
    pulse(18.14, 18.48, 18.82, 19.41);
  const pause =
    pulse(5.6, 6.2, 7.6, 8.47) +
    pulse(11.18, 11.44, 11.72, 12.25) +
    pulse(16.17, 16.68, 17.39, 17.91) +
    at(21.3, 22.07) +
    1 -
    at(0.4, 0.99);
  const look = pause + 0.4 * pulse(1.69, 2.13, 2.29, 2.66);
  // Riposiziona la medaglia solo mentre è invisibile, prima del nuovo scintillio.
  const reset = 1 - at(17.61, 18.1);
  const carry = at(7.59, 8.22) * reset;
  const breath = sin((tau * 11 * t) / cycle);
  const pitch = air * (2 * flight - 1);
  const sway = 1.64 * breath + walk * (2.5 * cos(phase * 2) - 0.7 * sin(phase));
  // In volo interpoliamo solo le altezze di stacco e atterraggio.
  const floorAt = (x: number) => Math.min(ground(x), 0.5 * (ground(x - 14) + ground(x + 14)) + 0.7);
  const tiltAt = (x: number) => 0.82 * Math.atan2(ground(x + 14) - ground(x - 14), 28);
  const slope = launch ? mix(tiltAt(launch[0]), tiltAt(launch[1]), flight) * (1 - air) : tiltAt(x);
  const rotation =
    facing * slope * (1 - sit) +
    0.44 * pitch * facing +
    0.03 * walk * sin(phase) +
    0.165 * sniff -
    0.855 * sit;
  const shelf = launch ? mix(floorAt(launch[0]), floorAt(launch[1]), flight) : floorAt(x);
  const y =
    shelf -
    (pawHeight - spine) * scale -
    lift +
    scale *
      (sway + 8.8 * brace + 2.6 * sniff - 4 * sit - 6 * walk * Math.abs(slope) - 6 * turnDepth);
  const torso: Projection = (a, b) => {
    const X = a - 122,
      Y = b - spine;
    return [
      direction * (X * cos(rotation) - Y * sin(rotation)) * (0.695 + 0.305 * side) -
        direction * sit * 5,
      Y * cos(rotation) + X * sin(rotation) + 0.015 * breath * Y,
    ];
  };
  const hip = torso(92, 112);
  const headX =
    facing * (51 + 4.5 * sniff - 39 * sit + 3 * air) +
    1.4 * walk * sin(phase) +
    2.2 * sin(2 * phase) * walk;
  const rawHeadY =
    -36 -
    30 * sit +
    (30 - 13 * carry) * sniff -
    3.1 * look +
    3.1 * brace +
    5.4 * air +
    12 * pitch * facing +
    slope * 42 * facing * (1 - sit) +
    2.08 * walk * sin(phase * 2 - 0.55) +
    1.4 * sin((t * 16 * tau) / cycle);
  const headY = Math.min(rawHeadY, (rock(x + headX * scale) - y) / scale - 42 - 21 * carry);
  const yaw =
    1.43 * facing -
    0.45 * pause * facing -
    0.97 * sit * facing +
    0.25 * sniff * facing -
    0.17 * sin((t * 7 * tau) / cycle) * look -
    0.59 * sin(Math.PI * turn) * cos(Math.PI * turn);
  const nod =
    (0.1 +
      0.22 * sniff +
      0.045 * walk * sin(2 * phase) +
      0.075 * sin((t * 7 * tau) / cycle) +
      0.19 * air * (2 * flight - 1) * facing) *
      facing +
    0.17 * look * sin((t * 5 * tau) / cycle) +
    0.1 * sit * sin(4 * t) +
    0.06 * sniff * sin(18 * t) +
    slope * 0.54;
  // L'anello passa dalla roccia alle zampe e poi alla bocca, anche nei salti.
  const lip = 7 + 9.02 * (yaw - 1),
    mouthX = headX + lip * cos(nod) - 30 * sin(nod),
    mouthY = headY + lip * sin(nod) + 30 * cos(nod);
  const grab = at(5.14, 6.12) * reset,
    drop = at(15.44, 15.94) * reset;
  const coinX = mix(mix((249 - x) / scale, headX * 0.58 + 6, grab), mouthX, carry);
  const coinY = mix(
    mix((rock(249) - 4 - y) / scale, 0.7 + 1.5 * sin(5 * t), grab),
    mouthY + 16.65,
    carry,
  );
  const medalX = mix(coinX, (24 - x) / scale, drop),
    medalY = mix(coinY, (rock(24) - 4 - y) / scale, drop) - 7 * sin(Math.PI * drop);
  const shine =
    pulse(0.92, 1.24, 1.29, 1.6) +
    pulse(4.05, 4.23, 4.3, 4.52) +
    pulse(6.39, 6.61, 6.73, 7.1) +
    pulse(11.38, 11.55, 11.64, 11.95) +
    pulse(16.81, 17.19, 17.31, 17.62) +
    pulse(21.57, 21.94, 22.05, 22.44);
  const visible = 1 - at(17.16, 17.61) + at(21.4, 21.96);
  const lifted = grab * (1 - drop);
  const medal = {
    x: medalX,
    y: medalY,
    shine,
    rotation: 0.28 * (1 - lifted) + (0.13 * sin(5 * t) + walk * 0.19 * sin(phase - 0.9)) * lifted,
    size: visible * (2 + lifted * (0.67 + 0.55 * sit * (1 - carry))),
    tilt: 0.6 + 0.4 * lifted,
    layer: t < 5.13 || t >= 15.82 ? "ground" : t < 7.96 ? "paws" : "mouth",
  };
  const paws = steps.map(([stride, up], i) => {
    const foreleg = i % 2 === 1,
      near = i < 2;
    const { home, root } = legs[i];
    const spread = (near ? -1 : 1) * turnDepth,
      dx = near ? 0 : 1 - 6 * walk;
    const tx = (root - 122) * facing + spread * (foreleg ? 23 : 26);
    const anchor = torso(root, spine);
    const jointX = mix(anchor[0], tx, turnDepth);
    let jointY = anchor[1];
    let footX = (home + dx - 122) * facing + spread * (foreleg ? 20 : 24) + stride / scale;
    const stepTurn = sin(turn * Math.PI * 4 + (near ? 0 : Math.PI) + (foreleg ? Math.PI : 0));
    const turnLift = 8 * turnDepth * clamp(stepTurn);
    footX +=
      facing * air * (foreleg ? 27 : -22) * (foreleg ? 0.18 + flight : 1.2 - flight) +
      (near ? 1 : -1) * facing * air * 4;
    footX = mix(footX, (i < 2 ? -15 : 6) * facing, !foreleg ? sit : 0);
    const groundY = launch
      ? mix(rock(launch[0] + scale * footX), rock(launch[1] + scale * footX), flight)
      : rock(x + footX * scale);
    const stepY = groundY + (near ? 0 : -3.7) * (1 - turnDepth) + (foreleg ? 0.75 : -6) * turnDepth;
    const yLand = (stepY - y - lift) / scale;
    let footY =
      mix(yLand, 35 + (foreleg ? 24 : -19) * (flight - 0.5) + (near ? -2 : 3), air) -
      up / scale -
      turnLift;
    if (footY - jointY < 33) jointY = footY - 33;
    if (footY - jointY > 70) jointY = footY - 70;
    if (foreleg) {
      const offset = near ? -21 : 21;
      footX = mix(footX, medalX + offset, hold);
      footY = mix(footY, medalY + 10, hold);
    }
    return {
      jointX,
      jointY,
      footX,
      footY,
      foreleg,
      near,
      rise: up,
      angle: facing * air * (foreleg ? -0.33 + 0.7 * flight : 0.68 - 0.52 * flight),
    };
  });

  return {
    t,
    x,
    y,
    air,
    walk,
    hip,
    torso,
    headX,
    headY,
    nod,
    yaw,
    sniff,
    look,
    facing,
    side,
    direction,
    turnDepth,
    sit,
    hold,
    paws,
    medal,
  };
}
export type Pose = ReturnType<typeof vedettaPose>;
export type Paw = Pose["paws"][number];
