import { g, logo, cx, layer, place, glow, ease, out } from "./draw.mjs";
import { measure, ink, faces, backdrop, arc } from "./lettering.mjs";
import { members } from "../timeline.mjs";
const { max } = Math;
const typeScale = 0.9;
export const headings = {
  room: {
    start: 0,
    end: 106,
    top: 222,
    sizes: [98, 98, 152],
    lines: ["APRI ANCHE TU", "LA TUA SCUOLA DI", "LUDOSPORT!"],
    white: 2,
    age: [8, 14, 21],
  },
  office: {
    start: 106,
    end: 201,
    top: 1394,
    sizes: [101, 137],
    lines: ["CERCA I TUOI", "PRIMI ISCRITTI"],
  },
  port: { start: 201, end: 296, top: 266, sizes: [99, 131], lines: ["SCOPRI", "NUOVI TALENTI"] },
  gym: {
    start: 296,
    end: 469,
    top: 244,
    sizes: [98, 131],
    lines: ["FAI CRESCERE", "LA TUA SCUOLA"],
  },
  lesson: {
    start: 465,
    end: 613,
    top: 269,
    sizes: [101, 137],
    lines: ["DALLE LEZIONI", "IN PALESTRA..."],
  },
  champions: {
    start: 613,
    end: 750,
    top: 1422,
    sizes: [78, 102],
    lines: ["...ALLA", "CHAMPIONS’ ARENA!"],
    age: [0, 7],
  },
  live: {
    start: 750,
    end: 875,
    top: 272,
    sizes: [94, 124],
    lines: ["ISPIRATO AD", "UN VERO SPORT"],
  },
  legend: {
    start: 1003,
    end: 1130,
    top: 1399,
    sizes: [105, 172],
    lines: ["ENTRA NELLA", "LEGGENDA"],
    age: [17, 33],
  },
};

function headline(id, f) {
  const { start, end, top, sizes, lines, white = 1, age } = headings[id],
    slow = id === "room" ? 0.7 : 1;
  let b = top,
    width = 0;
  const rows = lines.map((text, j) => {
    let size = sizes[j],
      spacing = j < white ? -0.032 : -0.045;
    if (j) b += size * (j === white ? 0.96 : 0.92);
    const a = (f - start - (age ? age[j] : j * 7)) * slow;
    let m = measure(text, size, faces.headline, spacing);
    width = max(m.width, width);
    return {
      text,
      size,
      spacing,
      y: b,
      a,
      kind: j < white ? "paper" : id === "champions" ? "arena" : id === "legend" ? "sun" : "emblem",
      w: m.width,
    };
  });
  layer(1 - ease(end - 5, end, f), () => {
    const x = 83;
    const pivot = (top - sizes[0] * 0.75 + b) / 2;
    g.translate(485, pivot);
    g.scale(typeScale, typeScale);
    g.translate(-485, -pivot);
    backdrop(x, b, width, b - top + sizes[0] * 0.75, ease(-1, 7, rows[0].a));
    for (let { text, size, spacing, y, a, kind } of rows) {
      if (a < 0) continue;
      const d = 1 - out(0, 9, a),
        hot = kind !== "paper";
      layer(ease(-1, 5, a), () =>
        ink(text, x - (hot ? 58 : 25) * d, y + 9 * d, size, kind, "left", faces.headline, spacing),
      );
    }
    const last = rows.at(-1);
    arc(x + 1, b + 28, last.w, last.a - 2, last.kind);
  });
}
function brand(f) {
  const i = f - 875;
  const enter = out(0, 11, i);
  const finale = ease(1003, 1014, f);
  const scale = Math.min(800 / logo.width, 470 / logo.height) * (1 - 0.13 * finale);
  layer(ease(0, 8, i), () =>
    place(cx, 292 + 22 * (1 - enter) - 29 * finale, 1, () => {
      glow(0, 108, 660, "#020b1a", 0.79, 0.42);
      glow(0, -83, 230, "#f8aa36", 0.14, 0.72);
      const w = logo.width * scale,
        h = logo.height * scale;
      g.drawImage(logo, -w / 2, -h / 2, w, h);
    }),
  );
}

function count(f) {
  place(cx, 1463, typeScale, () => {
    g.translate(-cx, -1463);
    memberText(f);
  });
}
function memberText(f) {
  const n = members(f),
    v = n === 1000 ? "1.000" : String(n);
  let grow = ease(4, 10, n) + ease(62, 100, n) + ease(880, 1000, n);
  let end = 370 + 60 * grow;
  const size = n === 1000 ? 154 : 177;
  glow(cx, 1463, 624, "#010b1c", 0.59, 0.32);
  ink(v, end, 1522, size, "emblem", "right", faces.headline, -0.045, true);
  ink(
    n === 1 ? "ISCRITTO" : "ISCRITTI",
    end + 36,
    1492,
    89,
    "paper",
    "left",
    faces.headline,
    -0.022,
  );
}
function letters(f, s) {
  const { id, first } = s,
    i = f - first;
  const key = id.startsWith("gym") ? "gym" : id === "introLesson" ? "lesson" : id;
  if (headings[key]) headline(key, f);
  if (key === "gym") count(f);
  if (key === "lesson" && f < 470)
    layer(1 - ease(464, 470, f), () => {
      g.translate(0, -29 * ease(464, 470, f));
      count(464);
    });
  if (id === "harbor" || id === "legend") {
    brand(f);
    if (id === "harbor") {
      const q = out(7, 21, i);
      layer(ease(7, 19, i) * (1 - ease(118, 127, i)), () => {
        place(cx, 610 + (1 - q) * 12, typeScale, () => {
          glow(0, 41, 675, "#010c1c", 0.68, 0.22);
          ink("Il gioco incrementale", 0, 0, 67, "paper", "center", faces.sub, -0.007);
          let width = ink(
            "dell’Ordine delle Onde",
            0,
            92,
            85,
            "emblem",
            "center",
            faces.headline,
            -0.031,
          );
          arc(-width * 0.5, 126, width, i - 13, "emblem", true);
        });
      });
    }
  }
}

export { letters };
