import type { FirstDayCamera } from "./firstDayCamera";
import { texture, type Point } from "./roomLayout";

type Brush = CanvasRenderingContext2D;

function halo(ctx: Brush, x: number, y: number, w: number, h: number, ...colors: string[]) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(w, h);
  const light = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  colors.forEach((color, i) => light.addColorStop(i / (colors.length - 1), color));
  ctx.fillStyle = light;
  ctx.fillRect(-1, -1, 2, 2);
  ctx.restore();
}

function beam(ctx: Brush, a: Point, b: Point, c: Point, d: Point, ...colors: string[]) {
  const gradient = ctx.createLinearGradient(a[0], a[1], d[0], d[1]);
  colors.forEach((color, i) => gradient.addColorStop(i / (colors.length - 1), color));
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.moveTo(a[0], a[1]);
  for (const [x, y] of [b, c, d]) ctx.lineTo(x, y);
  ctx.fill();
}

function sunlight(ctx: Brush, at: FirstDayCamera["project"]) {
  const [u, v, k] = at(3.57, 2.61, 6.42);
  halo(ctx, u + .56 * k, v, 3.06 * k, 2.8 * k, "#ffe49e50", "#ffc05e17", "#ffdb8400");
  // Le quattro proiezioni sul parquet seguono gli angoli della finestra.
  const floor = (x: number, y: number) => at(x - y * 1.16, .015, 6.48 - y * 1.10);
  for (const left of [3.08, 4.32]) {
    for (const [low, high] of [[1.56, 2.61], [2.75, 3.69]]) {
      const right = left + 1.08;
      beam(ctx, at(left, high, 6.48), at(right, low, 6.48), floor(right, low), floor(left, high),
        "#ffecaf38", "#ffd28515", "#ffcc7608");
    }
  }
  for (const x of [3.13, 3.32, 3.39, 3.97]) {
    beam(ctx, at(x, 3.69, 6.48), at(x + .04, 3.69, 6.48), floor(x + .07, 3.69), floor(x, 3.69),
      "#fff3cf1f", "#ffd29b00");
  }
  halo(ctx, u, v, 1.25 * k, 1.02 * k, "#ffe6b13c", "#ffda6900");
  halo(ctx, u, v, 2.6 * k, .063 * k, "#ffe4ab2d", "#ffc38800");
}

function pendant(ctx: Brush, at: FirstDayCamera["project"], time: number, power: number, shade: HTMLImageElement) {
  const swing = Math.sin(time * 1.97);
  const [x, y, k] = at(.059 * swing, 2.85, 3.54);
  const [cx, cy] = at(0, 4.32, 3.54);
  const [bx, by] = at(0, 0, 3.54);
  halo(ctx, bx, by, k * 1.77, k * .41, `rgba(255,172,56,${.3 * power})`, "#ff8c2200");
  ctx.save();
  ctx.globalCompositeOperation = "source-over";
  ctx.fillStyle = "#071120";
  ctx.beginPath();
  ctx.ellipse(cx, cy, k * .08, k * .025, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(cx, cy - 3);
  ctx.lineTo(x, y - k * .33);
  ctx.strokeStyle = "#050d19";
  ctx.lineWidth = k * .018;
  ctx.stroke();
  ctx.translate(x, y);
  ctx.rotate(-.05 * swing);
  if (shade.naturalWidth) ctx.drawImage(shade, -.32 * k, -.35 * k, .64 * k, .444 * k);
  ctx.globalCompositeOperation = "screen";
  ctx.globalAlpha = power;
  const h = by - y;
  beam(ctx, [-.268 * k, 0, 0], [.268 * k, 0, 0], [1.32 * k, h, 0], [-1.32 * k, h, 0], "#ffb94588", "#ffb43833", "#ffba5412");
  beam(ctx, [-.15 * k, 0, 0], [.15 * k, 0, 0], [.73 * k, h, 0], [-.73 * k, h, 0], "#ffce612f", "#ffbd4000");
  halo(ctx, 0, .11 * k, 1.37 * k, 1.24 * k, "#ffd86650", "#ffbe361a", "#ffbd3600");
  halo(ctx, 0, .05 * k, .51 * k, .4 * k, "#fffaafd4", "#ffb63652", "#ff9f3c00");
  halo(ctx, 0, 0, .37 * k, .129 * k, "#ffffed", "#fff38b7e", "#ffbf3b00");
  ctx.restore();
}

export function firstDayLight(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext("2d");
  const shade = new Image();
  shade.src = texture("paralume");
  const dust = Array.from({ length: 225 }, (_, i) => ({
    x: (i * .7919) % 1 - .5, y: (i * .3251) % 1, z: (i * .427) % 1, radius: .35 + (i * .239) % 1.8,
  }));

  return (time: number, { project }: FirstDayCamera) => {
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.globalCompositeOperation = "screen";
    const dip = (start: number, width: number) => Math.exp(-(((time - start) / width) ** 2));
    const power = 1 - .52 * dip(3.49, .051) - .29 * dip(3.635, .055) - .34 * dip(5.944, .063)
      - .16 * dip(6.109, .061) - .22 * dip(9.17, .06);
    sunlight(ctx, project);
    pendant(ctx, project, time, power, shade);
    ctx.fillStyle = "#ffeaba";
    dust.forEach((p, i) => {
      const h = (p.y * 3.13 + .042 * time) % 3.13;
      const underLamp = i < 82;
      const x = p.x * (2.6 - h * .67) + (underLamp ? 0 : 4.41 - (3.14 - h) * 1.16);
      const z = underLamp ? 3.57 + p.z * 1.81 : 6.28 - (3.14 - h) * 1.10 + p.z * .64;
      const [u, v, scale] = project(x + Math.sin(time * .72 + i) * .075, h + .05 * Math.sin(1.37 * time + i), z);
      if (u < 0 || u > canvas.width || v < 0 || v > canvas.height || scale < 0) return;
      const size = p.radius * scale * .0042;
      ctx.globalAlpha = (.42 + .32 * Math.cos(2 * time + i)) * Math.min(1, h * 3, (3.13 - h) * 3) * (underLamp ? power : 1);
      ctx.beginPath();
      ctx.ellipse(u, v, size, size * .78, 0, 0, 2 * Math.PI);
      ctx.fill();
      if (i % 11 === 0) halo(ctx, u, v, size * 5, size * 5, "#ffdc8685", "#ffb03500");
    });
    ctx.globalAlpha = 1;
  };
}
