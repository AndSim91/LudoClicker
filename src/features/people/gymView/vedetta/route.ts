import { ease, pulse } from "../../sceneMotion";

export const cycle = 23.4;
export const tau = 2 * Math.PI;
export const mix = (a: number, b: number, u: number) => a + (b - a) * u;
export const clamp = (u: number) => Math.max(0, Math.min(1, u));
const smooth = (u: number) => u * u * (3 - 2 * u);

// Sommità degli scogli nel sistema 1440 × 810 del porto.
const contour = [
  [0, 711],
  [20, 711],
  [38, 707],
  [52, 707],
  [64, 710],
  [78, 715],
  [100, 726],
  [114, 734],
  [123, 743],
  [145, 739],
  [156, 740],
  [164, 744],
  [178, 747],
  [187, 749],
  [199, 760],
  [213, 755],
  [231, 752],
  [246, 750],
  [254, 752],
  [266, 766],
  [280, 779],
  [299, 788],
  [345, 808],
];
export function rock(x: number) {
  let i = 1;
  while (i < contour.length - 1 && contour[i][0] < x) i++;
  const [a, y] = contour[i - 1],
    [b, z] = contour[i];
  return mix(y, z, clamp((x - a) / (b - a))) + 2;
}
export const ground = (x: number) => (rock(x - 9) + 2 * rock(x) + rock(x + 9)) / 4;

// Secondi di partenza e arrivo, spostamento, numero di passi o altezza del salto.
// Il percorso si chiude sullo stesso scoglio senza riposizionare il personaggio.
const moves = [
  [1.01, 2.4, 19, 2],
  [3.57, 4.59, 9, 1],
  [11.27, 14.74, -92, 5],
  [17.83, 19.65, 33, 2],
  [20.7, 21.94, 12, 1],
];
const leaps = [
  [2.67, 3.36, 56, 35],
  [10.23, 11, -68, 37],
  [19.9, 20.54, 31, 30],
];
export function travel(t: number) {
  let launch: [number, number] | null = null;
  let x = 140,
    walk = 0,
    air = 0,
    flight = 0,
    lift = 0,
    phase = 0,
    brace = 0;
  const steps = [
    [0, 0],
    [0, 0],
    [0, 0],
    [0, 0],
  ];
  for (const [a, b, distance, count] of moves) {
    const profile = (r: number) => 0.38 * r + 0.62 * smooth(r);
    const progress = clamp((t - a) / (b - a)),
      fraction = profile(progress);
    x += distance * fraction;
    if (progress <= 0 || progress >= 1) continue;
    const total = count + 0.19,
      pace = progress * total;
    walk = ease(0, 0.14, progress) * ease(0, 0.14, 1 - progress);
    phase = pace * tau;
    // Gli appoggi sono sfalsati. Il piede a terra resta fermo mentre avanza il corpo.
    for (let i = 0; i < 4; i++) {
      const delay = [0, 0.24, 0.5, 0.74][i];
      const step = Math.min(count, Math.max(0, pace - delay));
      const hit = Math.floor(step),
        swing = clamp((step - hit) / 0.45);
      const station = (k: number) =>
        k === 0 ? 0 : k >= count ? 1 : profile((delay + k - 0.275) / total);
      steps[i] = [
        distance * (mix(station(hit), station(hit + 1), smooth(swing)) - fraction),
        Math.pow(Math.sin(Math.PI * swing), 1.25) *
          Math.min(5.47, (Math.abs(distance) / count) * 0.38),
      ];
    }
  }
  for (const [a, b, distance, height] of leaps) {
    const r = clamp((t - a) / (b - a));
    const fraction = r * (0.87 + 0.13 * r * (3 - 2 * r));
    x += distance * fraction;
    brace +=
      pulse(a - 0.3, a - 0.075, a - 0.035, a + 0.105, t) +
      0.95 * pulse(b - 0.095, b + 0.06, b + 0.09, b + 0.32, t);
    if (r > 0 && r < 1) {
      flight = r;
      air = 4 * r * (1 - r);
      lift = height * air;
      launch = [x - distance * fraction, x + distance * (1 - fraction)];
    }
  }
  return { x, walk, steps, air, lift, flight, phase, brace, launch };
}
