import { Path2D } from "@napi-rs/canvas";
import { g, luma, glow, layer, place, polygon, out, ease, line, star } from "./draw.mjs";
const { max, sin } = Math,
  P = Math.PI;
const faces = Object.freeze({ headline: "OndeDisplay", sub: "OndeBold" });
// The published mobile hero uses 900 italic, -.045em tracking and .92 line height.
// Optical left and right bounds keep the italic overhang inside the phone margins.
export const metrics = new Map();
let outlined = false;
export function useArtwork(labels) {
  for (const [key, { path, ...bounds }] of Object.entries(labels)) {
    metrics.set(key, { ...bounds, path: new Path2D(path) });
  }
  outlined = true;
}

function measure(t, size, face, spacing) {
  const key = [face, t, size, spacing].join("|");
  if (outlined) {
    if (!metrics.has(key))
      throw Error("Titolo mancante, esegui npm run trailer:titles per aggiornare «" + t + "»");
    return metrics.get(key);
  }
  g.font = size + "px " + face;
  g.textAlign = "left";
  g.textBaseline = "alphabetic";
  g.letterSpacing = size * spacing + "px";
  if (!metrics.has(key)) {
    const m = g.measureText(t);
    metrics.set(key, {
      advance: m.width,
      start: m.actualBoundingBoxLeft,
      width: m.actualBoundingBoxLeft + m.actualBoundingBoxRight,
    });
  }
  return metrics.get(key);
}

const styles = {
  paper: ["#ffffff", "#f4faff", "#d6e8f6"],
  emblem: ["#ffe8a5", "#efb85b", "#e2a13f"],
  arena: ["#fff4a8", "#ffdb44", "#f7bd33"],
  sun: ["#fff5b0", "#ffcf69", "#ffa63e"],
};

function ink(
  t,
  x,
  y,
  size,
  kind,
  align = "left",
  face = faces.headline,
  spacing = -0.045,
  stable = false,
) {
  g.save();
  const { start, width, advance, path } = measure(t, size, face, spacing);
  const drawLabel = (left, top) => {
    if (!path) return g.fillText(t, left, top);
    const shape = new Path2D();
    shape.addPath(path, { a: 1, b: 0, c: 0, d: 1, e: left, f: top });
    g.fill(shape);
  };
  const l = stable
    ? x - advance
    : x + start - (align === "center" ? width / 2 : align === "right" ? width : 0);
  const c = styles[kind];
  const high = kind === "emblem" || kind === "sun" || kind === "arena";
  const fill = luma(y - size * 0.75, y, [
    [0, c[0]],
    [0.44, c[1]],
    [1, c[2]],
  ]);
  g.shadowOffsetY = 5;
  g.shadowBlur = 14;
  g.shadowColor = "#010917cf";
  g.fillStyle = "#02101f";
  drawLabel(l, y + 2);
  g.shadowOffsetY = 0;
  g.shadowBlur = 0;
  g.shadowColor = "transparent";
  if (high) {
    g.fillStyle = kind === "sun" ? "#894212" : "#805321";
    drawLabel(l - 0.8, y + 3.3);
  }
  g.fillStyle = fill;
  drawLabel(l, y);
  g.restore();
  return width;
}
function backdrop(x, base, w, h, opacity, accent = true) {
  layer(opacity, () => {
    const mid = base - 0.5 * h;

    glow(x + w * 0.4, mid, w * 0.92, "#010919", 0.77, (h * 0.88 + 60) / (w * 0.92));
    glow(x + w * 0.78, mid, w * 0.58, "#010918", 0.53, (h * 0.75 + 62) / (w * 0.58));
    if (accent) glow(x + w * 0.43, base - 22, w * 0.66, "#efb85b", 0.085, 0.14);
  });
}
// A narrow luminous stroke drawn from the leading edge of the headline.
// The moving core and its light on the lower edge of the lettering travel together.
function arc(x, y, w, t, tone = "emblem", centered = false) {
  if (t <= 0) return;
  const q = ease(0, 16, t),
    u = q * w,
    tail = 1 - ease(11, 20, t);
  const hot = tone === "arena" ? "#ffda45" : tone === "sun" ? "#ffbf45" : "#efb85b",
    bright = tone === "arena" ? "#fff5b6" : tone === "sun" ? "#ffe89e" : "#ffe097";
  layer(ease(0, 3, t), () => {
    place(x, y, 1, () => {
      const stops = centered
        ? [
            [0, hot + "00"],
            [0.32, hot],
            [0.5, bright],
            [0.68, hot],
            [1, hot + "00"],
          ]
        : [
            [0, bright],
            [0.38, hot],
            [0.88, hot + "44"],
            [1, hot + "00"],
          ];
      let track = luma(0, 0, stops, 0, w);
      g.save();
      g.beginPath();
      g.rect(-9, -12, u + 10, 24);
      g.clip();
      const p = centered
        ? [
            [0, 0],
            [w * 0.5, -2.5],
            [w, 0],
            [w * 0.5, 2.5],
          ]
        : [
            [-1, -3],
            [w * 0.73, -1],
            [w, 0],
            [w * 0.74, 1],
            [-3, 4],
          ];
      polygon(p, track);
      g.restore();
      const root = centered ? w * 0.5 : 85;
      glow(root, 0, 196, hot, 0.3 * (centered ? ease(0.38, 0.5, q) : 1), 0.064);
      if (tail > 0) {
        glow(u, 0, 137, hot, 0.62 * tail, 0.2);
        glow(u, 0, 74, bright, 0.88 * tail, 0.094);
        const start = max(0, u - 199);
        layer(tail, () => {
          line(
            start,
            0,
            u + 1,
            0,
            luma(
              0,
              0,
              [
                [0, "#ffecba00"],
                [1, "#fffae9"],
              ],
              start,
              u,
            ),
            2.65,
          );
          star(u, 0, 10 + 6 * sin(q * P), "#fff8cb");
          for (let j = 0; j < 5; j++) {
            let v = (t - 3 - j * 2) / 7;
            if (v < 0 || v > 1) continue;
            const px = w * ease(0, 16, 3 + j * 2) + 36 * v,
              py = sin(j * 3.86 + 1) * (25 + j * 3) * v;
            layer(0.86 * (1 - v), () => line(px, py, px + 4, py + 0.15 * py, bright, 2));
          }
        });
      }
    });
  });
}

export { measure, ink, faces, backdrop, arc };
