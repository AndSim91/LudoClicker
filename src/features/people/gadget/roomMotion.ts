import type { GadgetProductId } from "../../../game/types";
import { backgroundLayer, ease, pulse as bell } from "../sceneMotion";
import { bindTranslation } from "../svgTranslation";
import type { ShopSetup } from "./shopModel";
import { type FindPart, clip, move, xy, rot, sc, alpha, set, r2 } from "./shopSvg";

const { sin, cos, PI, pow } = Math,
  tau = PI * 2;

export function bindRoom(root: SVGSVGElement, el: FindPart, setup: ShopSetup) {
  const clothes = Array.from(root.querySelectorAll<SVGElement>("[data-laundry]"), (node) => ({
    node,
    k: Number(node.dataset.laundry),
  }));
  const motes = Array.from(root.querySelectorAll<SVGCircleElement>("#bg-dust circle"),
    node => ({ node, shift: bindTranslation(node) }));
  const rows = root.querySelectorAll("#bg-slips .slip");
  const pulses = root.querySelectorAll("#bg-beats rect");
  const stars = root.querySelectorAll("#bg-stars use");
  const goods = Array.from(root.querySelectorAll<SVGElement>("[data-shelf]"), (node) => ({
    node,
    id: node.dataset.shelf,
    hanging: node.dataset.hanging === "true",
    glint: node.nextElementSibling,
  }));
  const selling = setup.task === "sale";
  let lastSlip: number | undefined;
  const background = backgroundLayer(t => {
    const w = (t * tau) / 10;
    move(el("boat"), xy(111 + ((t * 7) % 90), 211 + sin(7 * w)));
    alpha(el("beacon"), 0.37 + 0.53 * pow(sin(w * 4), 6));
    move(el("birds"), xy(127 + 42 * sin(w * 0.5), 108 + 6 * cos(w * 3)));
    move(el("swing"), rot(sin(w * 2.7) * 3, 224, 6));
    move(el("tail"), rot(-12 + 22 * sin(w * 2.3), 16, 0));
    move(el("eyes"), xy(0, -35) + sc(1, 1 - 0.94 * bell(0.1, 0.18, 0.23, 0.33, t % 4.5)) + xy(0, 35));
    clothes.forEach(({ node, k }) => move(node, rot(-4 + 8 * sin(w * 4 + k) + 3 * sin(7 * w + k))));
    move(el("light"), rot(1.7 * sin(w * 1.6), 774, 0));
    motes.forEach(({ node, shift }, i) => {
      shift(r2(13 * sin(w + i * 8)), r2(17 * cos(1.4 * w + i)));
      alpha(node, 0.068 + 0.72 * pow(0.5 + 0.5 * cos(w * 3 + i * 8), 3));
    });

    stars.forEach((star, j) =>
      move(star, xy(395 + 117 * j, 258) + rot(16 * sin(4 * t)) + sc(0.54 + 0.24 * sin(t * 4 + j * 2))),
    );
    move(el("best"), xy(0, -1.7 * sin(t * 3)));
    move(el("windowShine"), xy(306 + 470 * ((t * 0.165) % 1), 66));
    const slip = Math.floor(t * 2);
    if (slip !== lastSlip) {
      rows.forEach((n, j) => set(n, "width", 23 + 14 * (0.5 + 0.5 * sin(j * 9 + slip))));
      lastSlip = slip;
    }
  });
  return (t: number, v: number, product?: GadgetProductId) => {
    background(t);
    const w = (t * tau) / 10;
    const f = clip((v - 0.46) / 0.18);
    goods.forEach(({ node, id, hanging, glint }, j) => {
      move(node, rot(hanging ? sin(t * 2.7 + j) * 2.4 : sin(t * 1.1 + j) * 0.5, 0, -38));
      if (id === product) move(glint, xy(28 * f, -26 * f) + sc(1.6 * sin(f * PI)) + rot(f * 80));
      alpha(glint, id === product ? sin(f * PI) : 0);
    });
    if (setup.design) {
      const printing = !product ? 0 : bell(0.01, 0.07, 0.45, 0.56, v),
        h = !product ? 0 : ease(0.03, 0.46, v),
        dx = printing * 20 * sin(w * 16);
      move(el("carriage"), xy(0, 83 + printing * (51 - 48 * h)));
      move(el("extruder"), xy(924 + dx, 0));
      alpha(el("hot"), printing * (0.78 + 0.22 * sin(t * 26)));
      set(el("mask"), "y", 149 - 54 * h);
      set(el("mask"), "height", 55 * h);
      set(el("machine"), "width", 35 * h);
    }
    const ding = !selling ? 0 : bell(0.6, 0.68, 0.78, 0.85, v);
    move(el("alert"), xy(1139, 58) + sc(0.7 + ding * 0.63) + rot(10 * ding * sin(w * 28)) + xy(-1139, -58));
    alpha(el("alert"), 0.24 + ding * 0.76);
    move(el("receipt"), xy(0, 209) + sc(1, 0.02 + 0.98 * bell(0.65, 0.8, 0.91, 0.98, v)) + xy(0, -209));
    const beat = bell(0.31, 0.41, 0.58, 0.68, v);
    pulses.forEach((n, i) => {
      const a = pow(0.5 + 0.5 * cos(t * 9 - i * 1.3), 2),
        h = 7 + (22 + setup.rhythm * 2) * a * beat;
      set(n, "height", h);
      set(n, "y", 280 - h * 0.5);
      alpha(n, 0.46 + 0.54 * a);
    });
  };
}
