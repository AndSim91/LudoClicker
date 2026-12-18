// Coordinate del panorama condivise con le scene che partono dalla Lanterna.
export const HARBOR = {
  panorama: "/assets/genova-notte.webp",
  width: 1440,
  height: 810,
  lamp: { x: 1239, y: 193 },
} as const;

// Le vedute diurne hanno prospettive proprie, diverse dal porto notturno.
export const DAYLIGHT = {
  sunrise: "/assets/intro/porto.webp",
  promenade: "/assets/eventi/porto-antico.webp",
} as const;

/** Posizione della lampada nella scena dopo aver inquadrato il panorama senza deformarlo. */
export function frameHarbor(x: number, y: number, width: number) {
  const scale = width / HARBOR.width;
  return {
    frame: { x, y, width, height: HARBOR.height * scale },
    lamp: { x: x + HARBOR.lamp.x * scale, y: y + HARBOR.lamp.y * scale },
  };
}
