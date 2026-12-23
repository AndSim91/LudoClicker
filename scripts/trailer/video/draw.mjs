import { createCanvas, GlobalFonts, loadImage } from "@napi-rs/canvas";
const W = 1080,
  H = 1920,
  cx = 540,
  P = Math.PI;
const { sin, cos } = Math;
const stage = createCanvas(W, H),
  g = stage.getContext("2d");
// Questi identificatori fanno parte delle chiavi dei titoli già tracciati.
export const faces = Object.freeze({ headline: "OndeDisplay", sub: "OndeBold" });
let logo;
export async function init(fonts, logoBytes) {
  if (fonts.headline)
    for (const [alias, path] of [
      [faces.headline, fonts.headline],
      [faces.sub, fonts.body],
    ]) {
      if (!GlobalFonts.registerFromPath(path, alias)) throw Error("Impossibile caricare " + path);
    }
  logo = await loadImage(logoBytes);
}
const mix = (a, b, t) => a + (b - a) * t,
  clamp = (x) => Math.min(1, Math.max(0, x)),
  ph = (a, b, x) => clamp((x - a) / (b - a)),
  smooth = (x) => x * x * (3 - 2 * x),
  ease = (a, b, x) => smooth(ph(a, b, x)),
  out = (a, b, x) => 1 - (1 - ph(a, b, x)) ** 3;

const luma = (y1, y2, stops, x1 = 0, x2 = 0) => {
  let grad = g.createLinearGradient(x1, y1, x2, y2);
  for (let [t, col] of stops) grad.addColorStop(t, col);
  return grad;
};
function box(x, y, w, h, fill) {
  g.fillStyle = fill;
  g.fillRect(x, y, w, h);
}
function layer(opacity, fn) {
  if (opacity <= 0) return;
  g.save();
  g.globalAlpha *= clamp(opacity);
  fn();
  g.restore();
}
function place(x, y, s, fn) {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  fn();
  g.restore();
}
function glow(x, y, r, color, a = 1, s = 1) {
  layer(a, () => {
    g.translate(x, y);
    g.scale(1, s);
    let grad = g.createRadialGradient(0, 0, 0, 0, 0, r);
    grad.addColorStop(0, color);
    grad.addColorStop(1, color + "00");
    box(-r, -r, r * 2, r * 2, grad);
  });
}
function line(x1, y1, x2, y2, c, w = 1) {
  g.strokeStyle = c;
  g.lineWidth = w;
  g.beginPath();
  g.moveTo(x1, y1);
  g.lineTo(x2, y2);
  g.stroke();
}

function star(x, y, r, c) {
  g.fillStyle = c;
  g.beginPath();
  g.moveTo(x, y - r);
  for (let j = 0; j < 4; j++) {
    let d = j * P * 0.5;
    g.quadraticCurveTo(x, y, x + cos(d) * r, y + sin(d) * r);
  }
  g.fill();
}

function polygon(p, c) {
  g.fillStyle = c;
  g.beginPath();
  g.moveTo(...p[0]);
  for (let a of p.slice(1)) g.lineTo(...a);
  g.closePath();
  g.fill();
}

export {
  W,
  H,
  cx,
  stage,
  g,
  logo,
  mix,
  ph,
  ease,
  out,
  box,
  luma,
  layer,
  place,
  glow,
  line,
  star,
  polygon,
};
