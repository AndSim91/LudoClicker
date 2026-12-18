import { DAYLIGHT } from "../harbor/harborGeometry";

// Metri, a partire dalla base del portatile. L'asse Z va verso la parete di fondo.
export type Point = [number, number, number];
export type Plane = { origin: Point; right: Point; down: Point; width: number; height: number };

const side = 5.84, roof = 4.32, back = 6.5;
export const screenHeight = .913;
export const screenPixel = (width: number, height: number) => Math.min(.5 / width, .28125 / height);

function front(width: number, height: number, origin: Point, w: number, h: number): Plane {
  return { width, height, origin, right: [w / width, 0, 0], down: [0, -h / height, 0] };
}

function flat(width: number, height: number, origin: Point, w: number, h: number): Plane {
  return { width, height, origin, right: [w / width, 0, 0], down: [0, 0, -h / height] };
}

function wing(x: number): Plane {
  return { width: 1452, height: 765, origin: [x, roof, back], right: [0, 0, -7.32 / 1452], down: [0, -roof / 765, 0] };
}

export const room = {
  soffitto: flat(1570, 960, [-side, roof, back], side * 2, 7.3),
  spalliere: wing(-side),
  tubi: wing(side),
  campo: flat(1900, 1200, [-side - .012, 0, back + .014], side * 2 + .024, 7.95),
  parete: front(2060, 763, [-side - .004, roof + .005, back], side * 2 + .008, roof + .011),
  porto: front(830, 760, [3.073, 3.703, back - .013], 2.353, 2.152),
  panca: front(668, 287, [-3.23, 1.05, 6.11], 2.77, 1.19),
  tavolo: flat(2048, 1024, [-.848, .74, .24], 1.696, .848),
  bordo: front(1600, 66, [-.847, .74, -.607], 1.694, .071),
  cornice: front(1600, 1040, [-.277778, 1.093556, 0], .555556, .361111),
};

export type Surface = keyof typeof room;
export const texture = (name: Surface | "paralume" | "tazza-onde") =>
  name === "porto" ? DAYLIGHT.sunrise : `/assets/intro/${name}.webp`;
export const firstDayTextures = [
  ...(Object.keys(room) as Surface[]).filter(key => key !== "bordo").map(texture),
  texture("paralume"),
  texture("tazza-onde"),
];

export function monitorPlane(width: number, height: number) {
  const pixel = screenPixel(width, height);
  return front(.5 / pixel, .28125 / pixel, [-.25, screenHeight + .140625, 0], .5, .28125);
}
