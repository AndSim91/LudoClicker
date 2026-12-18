import { writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { createCanvas, SvgExportFlag } from "@napi-rs/canvas";
import { artwork, bundle } from "./assets.mjs";
import { plan } from "./timeline.mjs";
import { init, g } from "./video/draw.mjs";
import { metrics } from "./video/lettering.mjs";
import { letters } from "./video/titles.mjs";

// Tracciati delle sole scritte finite della V11. Nessun file di font nella distribuzione.
const { faces, logo } = await bundle();
if (!faces.headline) throw Error("Per preparare i titoli serve Neo Sans Std");
await init(faces, logo);
for (const shot of plan) {
  for (let i = 0; i < shot.frames; i++) {
    g.reset();
    letters(shot.first + i, shot);
  }
}
const labels = {};
for (const [key, bounds] of metrics) {
  const [family, text, size, spacing] = key.split("|");
  const canvas = createCanvas(1600, 400, SvgExportFlag.ConvertTextToPaths);
  const ctx = canvas.getContext("2d");
  ctx.font = size + "px " + family;
  ctx.letterSpacing = size * spacing + "px";
  ctx.fillText(text, 0, 0);
  const path = [
    ...canvas
      .getContent()
      .toString()
      .matchAll(/<path d="([^"]+)"/g),
  ]
    .map((m) => m[1])
    .join(" ");
  if (!path) throw Error("Tracciato vuoto per " + text);
  labels[key] = { ...bounds, path };
}
writeFileSync(artwork, gzipSync(JSON.stringify(labels), { level: 9 }));
console.log("[trailer]", metrics.size, "scritte pronte per la pubblicazione");
