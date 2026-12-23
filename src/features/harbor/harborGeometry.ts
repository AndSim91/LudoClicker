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

// Limiti certi della vetrata, nelle coordinate del disegno che la contiene.
export interface WindowBounds { left: number; bottom: number; top?: number }

/** Posizione della lampada e limiti del vetro nel panorama originale. */
export function frameHarbor(x: number, y: number, width: number, glass?: WindowBounds) {
  const scale = width / HARBOR.width;
  return {
    frame: { x, y, width, height: HARBOR.height * scale },
    bounds: glass && {
      left: (glass.left - x) / scale,
      bottom: (glass.bottom - y) / scale,
      top: glass.top === undefined ? undefined : (glass.top - y) / scale,
    },
    lamp: { x: x + HARBOR.lamp.x * scale, y: y + HARBOR.lamp.y * scale },
  };
}
