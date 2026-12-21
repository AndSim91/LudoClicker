import type { FigurePose, Point } from "./athleteShape";
import { pulse } from "./sceneMotion";

// Curve cubiche senza sorpassi. Arresti e inversioni restano sui fotogrammi chiave.
function sample(keys: number[][], t: number) {
  if (t <= 0) return keys[0].slice(1);
  if (t >= keys.at(-1)![0]) return keys.at(-1)!.slice(1);
  const i = keys.findIndex(row => row[0] > t) - 1;
  const a = keys[Math.max(0, i - 1)], b = keys[i], c = keys[i + 1], d = keys[Math.min(i + 2, keys.length - 1)];
  const span = c[0] - b[0], u = (t - b[0]) / span;
  function tangent(l: number, r: number, dl: number, dr: number) {
    return l * r <= 0 ? 0 : 2 * span / (dl / l + dr / r);
  }
  return b.slice(1).map((v, k) => {
    const j = k + 1;
    const m = tangent(v - a[j], c[j] - v, b[0] - a[0], span);
    const n = tangent(c[j] - v, d[j] - c[j], span, d[0] - c[0]);
    return v + (c[j] - v) * u * u * (3 - 2 * u) + u * (1 - u) * ((1 - u) * m - u * n);
  });
}

// L'inizio e il ritorno rispettano la presa di presentazione della Forma corrente.
function restPose(pose: FigurePose, angle: number) {
  const [armed, free] = pose.arms;
  return {
    head: [0, ...pose.head, 0, 1],
    blade: [...armed[1], ...armed[2]!, angle],
    free: [...free[1], ...free[2]!],
  };
}

interface Tracks {
  posture: number[][]; // fase, busto, centro del capo (x,y), inclinazione, scala
  blade: number[][]; // fase, gomito (x,y), polso (x,y), angolo dell'elsa
  free: number[][]; // fase, gomito e polso del braccio libero
  gaze?: number[][]; // fase, rotazione verso il giocatore, inclinazione
}

function gesture(start: FigurePose, progress: number, tracks: Tracks) {
  const t = progress * tracks.posture.at(-1)![0];
  const [bend, x, y, tilt, scale] = sample(tracks.posture, t);
  const [ex, ey, hx, hy, angle] = sample(tracks.blade, t);
  const [lx, ly, wx, wy] = sample(tracks.free, t);
  const [turn, nod] = tracks.gaze ? sample(tracks.gaze, t) : [0, tilt];
  const hand: Point = [hx, hy];
  const pose: FigurePose = {
    ...start, frontal: true, joined: false, head: [x, y],
    headMotion: { tilt: tilt + (nod - tilt) * pulse(.56, .85, 3.1, 3.5, t), scale, turn },
    arms: [
      [start.arms[0][0], [ex, ey], hand],
      [start.arms[1][0], [lx, ly], [wx, wy]],
    ],
  };
  return { pose, bend, hand, angle };
}

export function recoilFromBlade(start: FigurePose, angle: number, progress: number) {
  const rest = restPose(start, angle);
  return gesture(start, progress, {
    posture: [
     [0, ...rest.head], [.19, ...rest.head], [.52, 6, 1.9, 97.3, 17, 1], [.69, 7, 2.3, 97.9, 21, 1],
     [.76, 5, 1.8, 97.3, 14, 1], [.955, -18, -2.05, 95.4, -12, 1], [1.09, -13, -1, 96, -7, 1],
     [1.2, -14, -1.7, 96.4, -12, 1], [1.33, -13, 1.6, 96.8, 10, 1],
     [1.47, -13, -2.15, 96, -13, 1], [1.61, -12, 1.55, 96.7, 10, 1],
     [1.76, -12, -1.9, 96, -11, 1], [1.93, -10, -1, 96.6, -7, 1],
     [2.19, 2, 1.7, 98.5, 15, 1], [2.43, 4, 1.8, 99, 19, 1], [2.63, 3, 1.9, 98.4, 16, 1],
     [2.83, 0, 1.6, 97, 5, 1], [3.02, -2, .75, 95.7, 1, 1],
     [3.18, 0, 1, 95.6, 1, 1], [3.325, 4, 1.6, 98.65, 14, 1], [3.52, -1, .4, 95.7, -2, 1], [3.75, ...rest.head]],
    blade: [
     [0, ...rest.blade], [.25, ...rest.blade], [.56, 8, 116.3, 15.2, 110.8, 1], [.715, 8, 116.3, 15.2, 110.8, 1],
     [.987, 15.3, 110.6, 25.55, 111, 39], [1.14, 15.45, 111, 25.2, 111.7, 31],
     [1.78, 15.2, 111.2, 25.3, 112.5, 32.5], [1.95, 14.55, 112.7, 24, 114.2, 30],
     [2.09, 12, 115.5, 19, 116.7, 41], [2.22, 10, 116.9, 12.2, 109, 48], [2.32, 12.1, 115.2, 5.6, 112.4, 51],
     [2.435, 12, 115, 5.2, 112, 42], [2.54, 12, 115.5, 5.4, 112.2, 57], [2.655, 12, 115.2, 5.9, 111.7, 42],
     [2.74, 9.3, 116.6, 10.6, 109.7, 30], [2.84, 8.2, 116.1, 15.2, 112, 15], [3, 7.8, 116.2, 17, 112, 7], [3.18, ...rest.blade], [3.35, 7.9, 116.6, 16.9, 114.7, 5], [3.75, ...rest.blade]],
    free: [
     [0, ...rest.free], [.72, -9.6, 117, -9.75, 125.9], [.827, -13.6, 114.3, -5.7, 114.2], [.93, -11.6, 112.8, -1.7, 106.4],
     [1.03, -8.6, 111, -1.6, 102.3], [1.45, -8.9, 111.1, -1.35, 102.3], [1.78, -8.45, 111, -1.5, 102.1],
     [1.98, -10.8, 115, -4.4, 107.4], [2.15, -10, 116.8, -1.75, 119.7],
     [2.32, -8.6, 116.6, 1.1, 116.1], [2.435, -8.6, 116, 1.4, 116.35],
     [2.54, -8.8, 116.4, .75, 115.15], [2.655, -8.5, 116, 1.7, 116.1],
     [2.85, -11.3, 116.2, -5.7, 121.7], [3.08, -10.35, 116.6, -11.25, 126.1], [3.34, ...rest.free], [3.75, ...rest.free]],
  });
}

export function lookAtPlayer(start: FigurePose, angle: number, progress: number) {
  const rest = restPose(start, angle);
  const hip = [-13.45, 114.9, -7.2, 119.7];
  return gesture(start, progress, {
    posture: [
     [0, ...rest.head], [.14, ...rest.head], [.38, 4, 2, 97.7, 14, 1], [.55, 4, 2, 97.7, 14, 1],
     [.795, 0, -.8, 96.2, 20, 1.035], [.96, -1, 0, 96.4, 23, 1.06], [1.24, 0, 0, 97.85, 25, 1.12],
     [1.59, 0, 0, 97.85, 25, 1.12],
     [1.735, -1, -2.55, 97.1, 1, 1.09], [1.92, 1.1, 2.5, 97.35, 43, 1.09],
     [2.09, -1.15, -2.48, 97, 0, 1.08], [2.27, .5, 1.6, 97.3, 39, 1.06], [2.395, 0, 0, 97, 23, 1.05],
     [2.505, 0, 0, 97, 23, 1.05], [2.72, -1.5, -.35, 96, 23, 1.025],
     [2.88, -1.8, 0, 95.6, 23, 1.02], [3.09, -1.8, 0, 95.6, 23, 1.02], [3.5, ...rest.head]],
    blade: [
     [0, ...rest.blade], [.33, ...rest.blade], [.64, 11.9, 115.4, 19.5, 120.8, 25],
     [.88, 11.55, 115.6, 18.3, 122.25, 28], [1.23, 11, 115.2, 18.4, 122.5, 27],
     [2.18, 11, 115.2, 18.4, 122.5, 27], [2.39, 10.7, 115.6, 17.9, 122.9, 34],
     [2.61, 8.5, 116.5, 17.9, 115.3, 14], [2.79, 7.05, 116.45, 16.1, 111.6, 3],
     [2.98, ...rest.blade], [3.5, ...rest.blade]],
    free: [
     [0, ...rest.free], [.54, ...rest.free], [.76, -14, 113.5, -9.6, 120.2], [.98, ...hip],
     [1.21, -14.5, 113.8, -7.2, 119.7], [2.42, -14.3, 114, -7.2, 119.7], [2.9, ...hip],
     [3.1, ...hip], [3.32, -12.1, 115.5, -11.6, 124.4], [3.5, ...rest.free]],
    gaze: [
      [0, 0, 0], [.57, 0, 0], [.855, 1, -1.5], [1.045, 1, 1.5], [1.24, 1, 0], [1.59, 1, 0],
     [1.745, 1.62, -8], [1.92, .28, 8], [2.09, 1.66, -7], [2.27, .45, 6], [2.395, 1, 0],
     [2.91, 1, 0], [3.11, 1, 0], [3.5, 0, 0],
    ],
  });
}
