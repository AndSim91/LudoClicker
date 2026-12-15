// Fotogrammi nello spazio del personaggio. Le coordinate sono proiettate
// sul molo, così un movimento in profondità descrive un arco sullo schermo.
type Key = [x: number, y: number, lightX: number, lightY: number, lean: number, dip: number];
type Point = { x: number; y: number };

const sequences = {
  overhead: [
    [10, 80, -17, 48, -4, 0], [13, 79, 4, 38, -2, 0], [17, 85, 37, 48, 1, 0],
    [20, 96, 59, 77, 4, 3], [24, 112, 67, 115, 6, 6], [24, 121, 64, 137, 7, 9],
  ],
  sweep: [
    [-9, 112, -50, 106, -5, 6], [-7, 116, -41, 126, -4, 7], [5, 119, -2, 138, -2, 7],
    [15, 118, 39, 137, 1, 6], [20, 115, 59, 130, 4, 5], [24, 114, 66, 121, 6, 5],
  ],
  diagonal: [
    [12, 97, -12, 62, -6, 3], [16, 95, 10, 53, -4, 1], [20, 96, 34, 56, 1, 1],
    [21, 100, 54, 72, 4, 3], [22, 104, 64, 95, 5, 5], [24, 109, 65, 121, 7, 7],
  ],
  rising: [
    [14, 122, -18, 147, -5, 10], [19, 122, 11, 146, -2, 10], [22, 122, 44, 145, 1, 8],
    [24, 119, 62, 137, 3, 6], [24, 112, 67, 117, 5, 3], [23, 108, 65, 106, 6, 1],
  ],
  whirl: [
    [17, 114, 50, 137, 3, 5], [3, 121, -17, 145, 0, 9], [-15, 110, -53, 114, -6, 9],
    [-11, 93, -34, 59, -4, 5], [8, 87, 30, 52, 1, 1], [17, 99, 55, 81, 4, 2],
    [21, 115, 62, 116, 6, 6],
  ],
} satisfies Record<string, Key[]>;

export type Gesture = keyof typeof sequences;

function sample(keys: Key[], t: number) {
  const pos = t * (keys.length - 1);
  const i = Math.floor(pos);
  if (pos === i) return keys[i];
  const u = pos - i;
  const a = keys[Math.max(0, i - 1)];
  const b = keys[i];
  const c = keys[i + 1];
  const d = keys[Math.min(keys.length - 1, i + 2)];
  // Catmull-Rom mantiene la curva continua anche nei cambi di direzione.
  return b.map((v, j) => {
    const m = (c[j] - a[j]) / 2;
    const n = (d[j] - v) / 2;
    return v + u * (1 - u) * ((1 - u) * m - u * n) + u * u * (3 - 2 * u) * (c[j] - v);
  });
}

export function gestureDistance(gesture: Gesture, contact: Point) {
  return contact.x - sequences[gesture].at(-1)![2];
}

// La scia segue le posizioni precedenti nello spazio della scena, compreso
// lo spostamento del personaggio. Si assottiglia verso la coda.
function ribbon(keys: Key[], progress: number, distance: number) {
  const outside: string[] = [];
  const inside: string[] = [];
  for (let i = 0; i <= 10; i++) {
    const t = progress - Math.min(progress, .55) * (1 - i / 10);
    const [x, y, tx, ty] = sample(keys, t);
    const shift = (t - progress) * distance;
    const inset = .68 * i / 10;
    outside.push(`${tx + shift} ${ty}`);
    inside.push(`${tx + shift + (x - tx) * inset} ${ty + (y - ty) * inset}`);
  }
  const edge = `M${outside.join("L")}`;
  return { edge, trail: `${edge}L${inside.reverse().join("L")}Z` };
}

export function gesturePose(gesture: Gesture, progress: number, reset: number, balance: number, distance: number, glow: boolean) {
  const keys = sequences[gesture];
  const [x, y, tx, ty, lean, bend] = sample(keys, progress);
  const hand = { x: x + (14 - x) * reset, y: y + (116 - y) * reset };
  const tip = { x: tx + (18 - tx) * reset, y: ty + (76 - ty) * reset };
  const tilt = lean * (1 - reset) - balance * 7;
  const dip = bend * (1 - reset) + balance * 6;
  const dx = tip.x - hand.x;
  const dy = tip.y - hand.y;
  const scale = 10 / Math.max(1, Math.hypot(dx, dy));
  const other = gesture === "whirl" ? undefined : { x: hand.x - dx * scale, y: hand.y - dy * scale };
  const light = glow && progress > 0 && !reset ? ribbon(keys, progress, distance) : undefined;
  return { hand, tip, tilt, dip, other, trail: light?.trail, edge: light?.edge };
}
