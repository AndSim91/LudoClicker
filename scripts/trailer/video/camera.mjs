import { W, H, cx, g, mix, ph, out, luma, box, glow } from "./draw.mjs";
import { dust, waves } from "./effects.mjs";
const { cos, min, max } = Math,
  base = "#030e1c";
const texture = (f, c1, c2) => {
  let t = f / 25;
  box(0, 0, W, H, base);
  glow(525 + 80 * cos(t), 190, 870, c1, 0.72, 1.26);
  glow(520, 1510, 935, c2, 0.48, 0.95);
  glow(535, 1830, 710, "#084679", 0.37, 0.52);
};

// Altezza iniziale e finale, centro orizzontale relativo e quota del centro in pixel.
const atlas = {
  live: [1350, 1130, 0.5, 0.475, 1042, 1060],
  room: [1920, 1920, 0.5, 0.5, 960, 960],
  office: [951, 974, 0.54, 0.562, 842, 832],
  port: [1180, 1010, 0.548, 0.603, 1085, 1050],
  gym1: [1420, 1260, 0.5, 0.5, 887, 912],
  gym25: [1230, 1165, 0.5, 0.5, 906, 917],
  gym50: [1150, 1100, 0.5, 0.5, 908, 904],
  gym100: [1070, 1020, 0.5, 0.5, 906, 907],
  gym250: [1000, 945, 0.5, 0.5, 908, 910],
  gym500: [1060, 923, 0.5, 0.5, 902, 919],
  gym1000: [926, 863, 0.5, 0.5, 919, 915],
  introLesson: [801, 851, 0.5, 0.5, 1025, 1012],
  lesson: [1046, 1050, 0.5, 0.5, 1017, 1010],
  champions: [1120, 1192, 0.5, 0.5, 837, 830],
  harbor: [1380, 1450, 0.486, 0.518, 1230, 1195],
  legend: [1410, 1540, 0.5, 0.5, 935, 978],
};

const bumps = [106, 171, 201, 296, 465, 539, 613, 701, 750, 875, 1003];
const effects = [210, 238, 266, 294, 625, 635, 645, 655, 667, 680, 697];
const bump = (f, arr = bumps) =>
  Math.max(0, ...arr.map((a) => (f < a ? 0 : Math.exp(-(f - a) * 0.48))));

export function project(img, f, s) {
  let { id, first, frames } = s,
    i = f - first,
    t = i / (frames - 1),
    q = 0.7 * t + 0.3 * out(0, 0.68, t);
  let [h0, h1, x0, x1, y0, y1] = atlas[id];
  if (id.startsWith("gym")) q = t;
  if (id === "live") {
    let v =
      i < 11
        ? [1220, 1190, 0.32, 0.55, 1025, 1035, 0, 10]
        : i < 62
          ? [1250, 1190, 0.524, 0.479, 1081, 1065, 11, 61]
          : i < 84
            ? [907, 871, 0.561, 0.553, 1019, 1020, 62, 83]
            : i < 115
              ? [626, 660, 0.512, 0.465, 1035, 1021, 84, 114]
              : [920, 979, 0.27, 0.265, 1021, 1011, 115, 124];
    [h0, h1, x0, x1, y0, y1] = v;
    q = ph(v[6], v[7], i);
  }
  let h = mix(h0, h1, q) * (1 + 0.018 * bump(f, effects) + 0.057 * bump(f)),
    w = (img.width / img.height) * h;
  let x = max(W - w, min(0, cx - w * mix(x0, x1, q)));
  let y = mix(y0, y1, q) - h / 2;
  if (id === "harbor") {
    box(0, 0, W, H, "#011132");
    g.drawImage(img, x, y, w, h);
    box(
      0,
      0,
      W,
      y + 237,
      luma(y, y + 237, [
        [0, "#011132"],
        [0.47, "#011132a8"],
        [1, "#01113200"],
      ]),
    );
    glow(cx, 190, 688, "#164e83", 0.51, 0.6);
    dust(f / 25, 0.79);
    return;
  }
  if (id === "room") {
    g.drawImage(img, 0, 0, W, H);
    box(
      0,
      0,
      W,
      745,
      luma(0, 745, [
        [0, "#010813cf"],
        [0.56, "#010913ac"],
        [0.68, "#0109138b"],
        [1, "#01051000"],
      ]),
    );
    box(
      0,
      1190,
      W,
      730,
      luma(1190, 1920, [
        [0, "#01091300"],
        [0.48, "#01091399"],
        [1, "#020915e0"],
      ]),
    );
    return;
  }
  let poster = id === "legend",
    actual = id === "live";
  let upper = id.startsWith("gym")
      ? "#13405a"
      : actual
        ? "#282766"
        : poster
          ? "#102554"
          : "#0c437c",
    lower = poster ? "#161c39" : actual ? "#1a2253" : "#06386b";
  texture(f, upper, lower);
  g.drawImage(img, x, y, w, h);
  let top = min(280, h * 0.236),
    bottom = min(290, h * 0.237);
  if (id === "office" || id === "lesson") top = 160;
  if (poster) {
    top = 286;
    bottom = 262;
  }
  if (id === "port") top = 198;
  if (actual) {
    top = i < 62 ? 96 : 44;
    bottom = i < 62 ? 199 : 72;
  }
  if (id === "introLesson") {
    top = 77;
    bottom = 62;
  }
  if (id.startsWith("gym") && Number(id.slice(3)) >= 1000) {
    top = 69;
    bottom = 61;
  }
  if (id === "lesson") {
    top = 81;
    bottom = 94;
  }
  const up = actual ? "#060d23" : poster ? "#051026" : "#061b30",
    down = actual ? "#050d23" : poster ? "#050e20" : "#041425";
  const coverTop = Math.max(0, y),
    coverBot = Math.min(H, y + h);
  box(
    0,
    0,
    W,
    coverTop + top,
    luma(coverTop - 1, coverTop + top, [
      [0, up],
      [0.12, up + "f6"],
      [0.55, up + "77"],
      [1, up + "00"],
    ]),
  );
  box(
    0,
    coverBot - bottom,
    W,
    H - coverBot + bottom,
    luma(coverBot - bottom, coverBot, [
      [0, down + "00"],
      [0.62, down + "a8"],
      [0.9, down + "fa"],
      [1, down],
    ]),
  );
  if (!poster) {
    glow(470, 174, 885, upper, 0.72, 0.54);
    glow(660, 1555, 775, lower, 0.64, 0.65);
    box(
      0,
      0,
      W,
      630,
      luma(0, 630, [
        [0, "#010715bb"],
        [0.66, "#030d1d39"],
        [1, "#020a1600"],
      ]),
    );
    box(
      0,
      1230,
      W,
      690,
      luma(1230, 1920, [
        [0, "#030a1700"],
        [0.36, "#04102366"],
        [1, "#020914bd"],
      ]),
    );
  }
  box(
    0,
    0,
    W,
    H,
    luma(
      0,
      0,
      [
        [0, "#010b204d"],
        [0.14, "#030f1c00"],
        [0.86, "#030f1c00"],
        [1, "#010b204d"],
      ],
      0,
      W,
    ),
  );
  if (!poster) waves(f / 25, 1730, 0.34);
  dust(f / 25, poster ? 0.39 : 0.35);
}
