import { ease, pulse } from "../people/sceneMotion";

// Il monitor inizialmente riempie la finestra. In verticale ne vediamo solo il centro.
// La cresta deve attraversare tutta la porzione visibile prima che cambi lo sfondo.
export const COVERED_AT = 2.6;
export const CAMERA_DELAY_MS = 3300;

const { sin, cos } = Math;
const spray = Array.from({ length: 420 }, (_, i) => ({
  x: (i * .618034) % 1, start: (i * .2793) % 1, speed: (i * .51238) % 1, size: .7 + (i * .823) % 3,
}));

export function crestAt(x: number, time: number, height: number) {
  const rise = ease(1.08, 2.76, time);
  const amplitude = pulse(1, 1.56, 2.21, 2.74, time);
  const swell = 112 * cos(x * .0051 - 6.4 * rise - .25) + 39 * sin(.0094 * x - rise * 10.4)
    + 24 * sin(.016 * x + rise * 7) - 128 * Math.exp(-(((x + 330 - 2070 * rise) / 228) ** 2));
  const foam = 5 * sin(.053 * x - rise * 18) + 2 * cos(.126 * x - rise * 28)
    + 2 * sin(.55 * x - time * 39) + 2.6 * sin(x * .293 + time * 21) + 1.6 * cos(1.1 * x + 3.4 * rise);
  return height + 32 - (height + 265) * rise + amplitude * ((x - 700) * .197 + swell + foam);
}

// Coordinate orizzontali normalizzate a 1440 per conservare il ricciolo anche sul telefono.
export function wash(ctx: CanvasRenderingContext2D, time: number, width: number, height: number) {
  if (time < 1 || time >= 3.12) return;
  const { width: w, height: h } = ctx.canvas;
  const scale = Math.min(w / width, h / height);
  const visibleHeight = height * scale;
  const horizontal = width * scale / w;
  const top = (h - visibleHeight) / 2;
  const left = (w - width * scale) / 2;
  const y = (x: number) => top + crestAt(x, time, visibleHeight);
  const edge = new Path2D();
  for (let x = -4; x <= w + 4; x += 2) edge.lineTo(left + x * horizontal, y(x));
  const sea = new Path2D(edge);
  sea.lineTo(w + 4, h + 4);
  sea.lineTo(-4, h + 4);
  sea.closePath();

  ctx.save();
  ctx.globalAlpha = 1 - ease(COVERED_AT, 3.12, time);
  const level = y(720);
  const body = ctx.createLinearGradient(0, level - 120, 0, level + 450);
  body.addColorStop(0, "#258ebd");
  body.addColorStop(.35, "#075886");
  body.addColorStop(.7, "#033764");
  body.addColorStop(1, "#05263e");
  ctx.fillStyle = body;
  ctx.fill(sea);
  ctx.clip(sea);
  ctx.lineJoin = "round";
  function foam(thickness: number, color: string) {
    ctx.strokeStyle = color;
    ctx.lineWidth = thickness;
    ctx.stroke(edge);
  }
  foam(65, "#168fc95c");
  foam(30, "#3acaff9c");
  foam(14, "#cbfff7");
  foam(5, "#ffffda");
  ctx.restore();

  ctx.save();
  const intensity = pulse(1.05, 1.53, 2.31, COVERED_AT, time);
  spray.forEach(({ start, speed, size, x }, i) => {
    const age = (time * (1.4 + speed) + start) % 1;
    const u = (x * w + age * 45 + w - 150 * time) % w;
    const px = left + horizontal * u;
    const py = y(u) + 7 - 4 * age * (1 - age) * (10 + 84 * speed ** 2);
    ctx.globalAlpha = intensity * (1 - age * .7);
    if (i % 15) {
      ctx.fillStyle = "#fffde6";
      const r = size * (1 - .61 * age);
      ctx.beginPath();
      ctx.ellipse(px, py, r * 1.32, r, 0, 0, 2 * Math.PI);
      ctx.fill();
    } else {
      ctx.fillStyle = "#ffdd8f";
      ctx.fillRect(px - 1, py - 6, 2, 12);
      ctx.fillRect(px - 4, py - 1, 8, 2);
    }
  });
  ctx.restore();
}
