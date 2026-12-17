import { ease, pulse } from "../people/sceneMotion";
import { screenHeight, screenPixel, type Plane, type Point } from "./roomLayout";

export const INTRO_MS = 12_000;
const closeZ = -.317;

// Secondi, posizione degli occhi, rotazione orizzontale, verticale, inclinazione e focale a 1440 × 810.
const stops = [
  [0, 0, screenHeight, closeZ, 0, 0, 0, 913],
  [.47, 0, screenHeight, closeZ, 0, 0, 0, 913],
  [1.32, -.008, 1.016, -.540, .2, -9.6, .24, 890],
  [2.28, -.022, 1.228, -.838, -2, -16.3, -.48, 864],
  [2.68, -.023, 1.259, -.88, -3, -14.5, -.4, 865],
  [3.65, -.095, 1.448, -.902, -19.8, -6.8, -1.05, 895],
  [4.38, -.143, 1.477, -.891, -26.2, -4.4, -.78, 948],
  [4.87, -.135, 1.485, -.86, -25.5, -4.15, -.54, 953],
  [5.93, -.016, 1.548, -.806, -2.5, 2.4, .51, 900],
  [6.43, .017, 1.555, -.786, .6, 1.85, .32, 892],
  [6.98, .039, 1.55, -.77, 3.8, .4, .13, 903],
  [7.95, .148, 1.483, -.773, 26.8, 3.8, 1.08, 1010],
  [8.44, .169, 1.47, -.762, 30.5, 4.2, .7, 1060],
  [8.95, .158, 1.454, -.76, 29.8, 3.3, .3, 1044],
  [9.58, .118, 1.326, -.777, 18.3, -11, -.37, 940],
  [10.08, .069, 1.254, -.77, 9.3, -21, -.57, 885],
  [10.43, .041, 1.217, -.739, 5.1, -21.5, -.31, 882],
  [11.19, .004, 1.037, -.513, .3, -12.3, .06, 894],
  [11.84, 0, screenHeight, closeZ, 0, 0, 0, 913],
  [INTRO_MS / 1000, 0, screenHeight, closeZ, 0, 0, 0, 913],
];

function gaze(seconds: number) {
  let index = 0;
  while (index < stops.length - 2 && seconds > stops[index + 1][0]) index++;
  const start = stops[index], end = stops[index + 1];
  const duration = end[0] - start[0];
  const t = Math.min(1, Math.max(0, (seconds - start[0]) / duration));

  // Interpolazione cubica monotona. La testa rallenta prima di cambiare direzione.
  function speed(i: number, column: number) {
    const before = stops[i - 1], here = stops[i], after = stops[i + 1];
    if (!before || !after) return 0;
    const a = (here[column] - before[column]) / (here[0] - before[0]);
    const b = (after[column] - here[column]) / (after[0] - here[0]);
    return a * b > 0 ? 2 * a * b / (a + b) : 0;
  }
  return (column: number) => start[column] + (end[column] - start[column]) * t * t * (3 - 2 * t)
    + duration * t * (1 - t) * ((1 - t) * speed(index, column) - t * speed(index + 1, column));
}

export function cameraAt(seconds: number, width: number, height: number) {
  const value = gaze(seconds);
  const x = value(1), y = value(2), z = value(3);
  const degree = Math.PI / 180;
  // In verticale si guarda la chiave all'andata e la tazza al ritorno.
  const narrow = 1 - ease(.45, 1.24, width / height);
  const keys = narrow * pulse(1.34, 2.64, 2.72, 4.3, seconds);
  const cup = narrow * pulse(9.02, 10.1, 10.42, 11.46, seconds);
  const yaw = (value(4) - 14 * keys + 13 * cup) * degree;
  const pitch = value(5) * degree, roll = value(6) * degree;
  const { cos, sin } = Math;
  const a = cos(yaw), b = sin(yaw), c = cos(pitch), d = sin(pitch), e = cos(roll), f = sin(roll);

  // A inizio e fine ripresa un pixel del gioco corrisponde a un pixel dello schermo.
  const close = -closeZ / screenPixel(width, height);
  const room = value(7) * Math.max(height / 1230, Math.min(width / 1440, height / 810));
  const lens = close + (room * (1 - .22 * (keys + cup)) - close) * ease(0, .42, closeZ - z);

  // Coordinate omogenee. La divisione per la profondità avviene nel browser
  // per i piani della stanza e qui per le luci e le particelle.
  function axis(dx: number, dy: number, dz: number): Point {
    const across = dx * a - dz * b, forward = dx * b + dz * a;
    const depth = forward * c + dy * d, down = forward * d - dy * c;
    return [
      lens * (across * e - down * f) + width / 2 * depth,
      lens * (down * e + across * f) + height / 2 * depth,
      depth,
    ];
  }
  function project(X: number, Y: number, Z: number): Point {
    const [u, v, depth] = axis(X - x, Y - y, Z - z);
    return [u / depth, v / depth, lens / depth];
  }
  // Il bordo di una tazza cilindrica resta orizzontale quando si gira la testa.
  function cupTransform() {
    const [rimX, rimY, scale] = project(.401, .868, -.18);
    const [baseX, baseY] = project(.401, .74, -.18);
    // L'illustrazione è larga 20 cm. Dal centro del bordo al fondo ci sono 330 px.
    const dx = (baseX - rimX) / 330;
    const dy = (baseY - rimY) / 330;
    return `matrix(${.2 * scale / 568},0,${dx},${dy},${rimX},${rimY})`;
  }
  function transform({ origin, right, down }: Plane) {
    const [a, b, c] = axis(...right);
    const [d, e, f] = axis(...down);
    const [u, v, w] = axis(origin[0] - x, origin[1] - y, origin[2] - z);
    return `matrix3d(${a},${b},0,${c},${d},${e},0,${f},0,0,1,0,${u},${v},0,${w})`;
  }
  return { project, transform, cupTransform, x, y };
}

export type FirstDayCamera = ReturnType<typeof cameraAt>;
