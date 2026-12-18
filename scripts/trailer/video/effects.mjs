import { g, W, H, cx, star, layer, glow, polygon, ph, out } from "./draw.mjs";
const P = Math.PI,
  { sin, cos } = Math;
const many = (n, fn) => Array.from({ length: n }, (_, i) => fn(i));

let seed = 29485;
function rand() {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
}
const specks = many(110, () => [rand() * W, rand() * H, rand(), rand() * P * 2]);
function dust(t, opacity = 1, full = false) {
  layer(opacity, () => {
    for (const [x, y, z, phi] of specks) {
      let u = x + 27 * sin(0.6 * t + phi),
        v = (y + H * 2 - t * (14 + z * 27)) % H;
      if (!full && v > 570 && v < 1340) continue;
      let a = (0.6 + 0.4 * sin(2 * t + phi)) * z,
        r = 0.4 + z * 1.65;
      g.fillStyle =
        phi < 3 ? "rgba(147,221,255," + 0.59 * a + ")" : "rgba(255,201,101," + 0.76 * a + ")";
      g.beginPath();
      g.arc(u, v, r, 0, 2 * P);
      g.fill();
      if (z > 0.935 && a > 0.42) star(u, v, 6.8 * a, g.fillStyle);
    }
  });
}
function waves(t, Y, opacity) {
  layer(opacity, () => {
    for (let i = 0; i < 16; i++) {
      let j = i / 15,
        c = i === 8 ? "#efbf62" : "#39b7dd";
      g.strokeStyle = c;
      g.lineWidth = i === 8 ? 1.8 : 1.35;
      g.globalAlpha = opacity * (i === 8 ? 0.77 : 0.2 + 0.4 * j);
      g.beginPath();
      for (let x = -5; x < W + 12; x += 8) {
        let y =
          Y +
          i * 9 +
          (62 + 29 * cos(t * 0.62 + j)) * sin(x * 0.0041 + t * 0.58 + 1.62 * j) +
          26 * sin(x * 0.0082 - t * 0.5 + j * 3) +
          63 * (x / W);
        if (x < 0) g.moveTo(x, y);
        else g.lineTo(x, y);
      }
      g.stroke();
    }
  });
}

function movement(f, s) {
  let { id, first } = s,
    i = f - first;
  if (!first || (id.startsWith("gym") && first !== 296)) return;
  if (id === "legend" || id === "harbor" || id.startsWith("gym")) {
    let q = (1 - ph(0, id === "legend" ? 11 : 6, i)) ** 2;
    if (q > 0) {
      let c = id === "harbor" || id === "legend" ? "#ffdc83" : "#64dcff";
      glow(cx, 901, 1300, c, (id.startsWith("gym") ? 0.28 : 0.74) * q, 0.9);
      glow(cx, 914, 900, "#ffffff", 0.9 * q, 0.054);
    }
  } else if (i < 6) {
    let t = out(0, 6, i);
    g.save();
    g.translate(-460 + 2050 * t, 0);
    g.transform(1, 0, -0.254, 1, 0, 0);
    polygon(
      [
        [-52, 0],
        [83, 0],
        [54, 1920],
        [-132, 1920],
      ],
      "#31c9ff",
    );
    polygon(
      [
        [8, 0],
        [62, 0],
        [46, 1920],
        [-14, 1920],
      ],
      "#f7fffe",
    );
    polygon(
      [
        [-95, 0],
        [-77, 0],
        [-151, 1920],
        [-199, 1920],
      ],
      "#076ee9",
    );
    g.restore();
  }
}

export { dust, waves, movement };
