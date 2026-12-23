import type { GadgetProductId } from "../../../game/types";
import { bindDeskPose } from "../applyTypingPose";
import { POSES } from "../athletePoses";
import type { Point } from "../athleteShape";
import { ease, pulse as bell } from "../sceneMotion";
import { bindBuyer } from "./buyerMotion";
import type { ShopSetup } from "./shopModel";
import { type FindPart, clip, lerp, blend, move, xy, rot, sc, alpha, set, show, r2 } from "./shopSvg";

const { abs, PI, cos, sin } = Math;
const hand = ([x, y]: Point): Point => [(x - 660) / 0.96, (y - 269) / 0.96];

// Scala del disegno, distanza della presa dal centro, attrezzo e stampa progressiva.
const grips: Record<
  GadgetProductId,
  [number, number, "needle" | "pen" | "sticker" | "press" | "none", boolean]
> = {
  keychain: [0.94, 23, "pen", true],
  "sticker-set": [0.97, 35, "sticker", true],
  wristband: [0.99, 29, "needle", true],
  mug: [1.08, 34, "press", true],
  tshirt: [1.03, 32, "press", true],
  cap: [1.1, 31, "pen", false],
  underwear: [1.03, 37, "none", false],
  "sports-tshirt": [1.04, 33, "needle", false],
  hoodie: [0.98, 38, "pen", false],
  "custom-hilt": [1.12, 34, "pen", false],
};

export function bindProduct(root: SVGSVGElement, el: FindPart, setup: ShopSetup) {
  const drawPose = bindDeskPose(root.querySelector<SVGGElement>("#bg-person")!);
  const buyer = bindBuyer(root, el);
  const samples = new Map(
    Array.from(root.querySelectorAll<SVGElement>("[data-sample]"), (node) => [
      node.dataset.sample,
      {
        node,
        print: node.querySelector(".print"),
        hiltGlow: node.querySelector(".sport-glow"),
        wearable: node.querySelector(".ring,.visor,.band,.seams,.laces"),
      },
    ]),
  );
  const tools = root.querySelectorAll<SVGElement>("[data-tool]");
  const handTool = el("tool");
  const sparks = root.querySelectorAll("#bg-sparks path");
  const shine = root.querySelectorAll("#bg-shine use");
  let previous: GadgetProductId | undefined;
  return (t: number, u: number, turn: number, id?: GadgetProductId, pair?: GadgetProductId) => {
    if (!id) {
      const a = sin(t * 3.2),
        b = sin(t * 5.8),
        lift = bell(0.64, 0.77, 0.9, 1, u);
      const x = 760 + 13 * a,
        y = 209 + 3 * b - 43 * lift;
      move(el("pencil"), xy(x, y) + rot(4 * a - 10 * lift));
      set(el("ink"), "stroke-dashoffset", 63 * (1 - ease(0.06, 0.68, u)));
      drawPose(
        POSES.workAtDesk({
          breath: sin(t * 2.9),
          sway: cos(t * 3.1),
          reach: 0.5,
          lean: 0.7,
          nod: 6 + 3 * a - 8 * lift,
          follow: 0.58 * lift,
          near: hand([x - 17, y - 25]),
          far: hand([791 + 5 * a, 197]),
        }),
      );

      return;
    }
    const [size, width, toolKind, printing] = grips[id];
    const { print, hiltGlow, wearable } = samples.get(id)!;
    if (previous !== id) {
      previous = id;
      samples.forEach(({ node }, key) => show(node, key === id));
      tools.forEach((node) => show(node, node.dataset.tool === toolKind));
      if (id === "sports-tshirt") set(wearable, "stroke-dasharray", 204);
      set(el("item"), "data-product", id);
      set(el("printHere"), "href", "#bg-" + id);
    }
    const a = bell(0.05, 0.13, 0.305, 0.371, u),
      stroke = sin(u * PI * 31),
      lean = 0.91 * a + (setup.task === "sale" ? 0.42 * bell(0.55, 0.65, 0.76, 0.82, u) : 0);
    const test = bell(0.33, 0.45, 0.54, 0.67, u),
      selling = setup.task === "sale";
    const pack = selling ? ease(0.56, 0.71, u) : 0,
      pass = selling ? bell(0.67, 0.75, 0.81, 0.9, u) : 0;
    const wave = bell(0.84, 0.9, 0.95, 1, u) * Number(selling && setup.training > 0);

    const q = sin(t * 3);
    const bagT = ease(0.51, 0.62, u);
    const bagX = 799 + 14 * pass,
      bagY = 208 - 54 * bagT + 5 * pass;
    const bagSize = 0.9 + 0.1 * bagT;
    const bagRot = -3 * pass;
    const itemX = 774 + 4 * q * a - 6 * test + 24 * pack;
    const itemY = 177 - 50 * test + 23 * pack + 2.6 * stroke * a;
    const tilt =
      (id === "custom-hilt" ? -4 * test : -7 + 9 * test) + 4 * stroke * a + 3.1 * sin(t * 4) * test;
    const zoom = size * (0.84 + 0.22 * test - 0.22 * pack);
    const angle = (tilt * PI) / 180,
      cs = cos(angle) * zoom,
      sn = sin(angle) * zoom;
    const local = (x: number, y: number): Point => [itemX + x * cs - y * sn, itemY + x * sn + y * cs];
    const scaled = xy(itemX, itemY) + rot(tilt) + sc(zoom);
    move(el("hero"), scaled);
    move(el("opening"), sc(1 / zoom) + rot(-tilt) + xy(-itemX, -itemY));
    set(el("opening"), "height", selling ? 100 + lerp(316, bagY, 0.999 * ease(0.59, 0.665, u)) : 420);
    alpha(el("hero"), (1 - ease(0.66, 0.698, u)) * ease(0.006, 0.072, u));
    alpha(el("shadow"), 0.46 * (1 - test) * (1 - pack));
    alpha(el("flare"), (0.25 + 0.35 * test) * test);
    const check = bell(0.441, 0.47, 0.49, 0.536, u);
    alpha(el("inspect"), id === "custom-hilt" ? 0 : 0.74 * check);
    move(el("inspect"), sc(0.72 + 0.39 * check));
    let dx = 0,
      dy = 2,
      tap = 0;
    const march = ease(0.09, 0.32, u);
    const stitch = sin(t * 26);
    if (id === "keychain") {
      dx = 8 * sin(t * 13);
      dy = 20 - 23 * march;
      move(wearable, rot(sin(t * 11) * 11 * test, 0, -12));
    }
    if (id === "sticker-set") {
      dy = -15 - 25 * (1 - ease(0.15, 0.26, u));
      dx = -20 * (1 - ease(0.13, 0.25, u));
      tap = 1;
    }
    if (id === "wristband") {
      dx = 15 * sin(PI * 2 * march);
      dy = 5 - 15 * cos(PI * 2 * march) + 4 * stitch;
    }
    if (id === "mug") {
      dx = -5;
      dy = 2 - 24 * (1 - bell(0.13, 0.2, 0.26, 0.33, u));
      tap = 1;
    }
    if (id === "tshirt") {
      dy = 4 - 26 * (1 - bell(0.1, 0.18, 0.27, 0.34, u));
      tap = 1;
    }
    if (id === "cap") {
      dx = 6 + 14 * stroke;
      dy = 13 + 3 * stroke;
      move(wearable, xy(0, 3 * stroke * a) + rot(9 * stroke * a, -16, 10));
    }
    if (id === "underwear") {
      move(wearable, sc(1 + 0.12 * abs(stroke) * a, 1));
    }
    if (id === "sports-tshirt") {
      set(wearable, "stroke-dashoffset", 204 * (1 - march));
      dx = -24 + 3 * stitch;
      dy = -29 + 62 * march;
    }
    if (id === "hoodie") {
      dx = -13 + 5 * stroke;
      dy = -10 + 7 * stroke;
      set(wearable, "d", "M-4 -24L" + r2(dx) + " " + r2(dy) + "M4 -24L15 " + r2(-11 - 5 * stroke));
    }
    if (id === "custom-hilt") {
      dx = 22 + 3 * stroke;
      dy = -3 + 2 * stitch;
    }
    const light = bell(0.397, 0.455, 0.496, 0.538, u);
    if (hiltGlow) {
      move(hiltGlow, sc(1, 0.17 + 0.83 * light));
      alpha(hiltGlow, light);
      alpha(el("flare"), light * 0.77);
    }
    alpha(
      print,
      printing ? ease(id === "sticker-set" ? 0.24 : 0.144, id === "sticker-set" ? 0.278 : 0.285, u) : 1,
    );
    show(handTool, toolKind !== "none" && a > 0.01);
    const toolAlpha = ease(0.38, 0.92, a) * (id === "sticker-set" ? 1 - ease(0.245, 0.275, u) : 1);
    alpha(handTool, toolAlpha);
    if (toolAlpha && toolKind !== "none") move(handTool, xy(...local(dx, dy)) + rot(tilt) + sc(zoom));
    const contact: Point =
      toolKind === "needle"
        ? [-10, -16]
        : tap === 1
          ? id === "sticker-set"
            ? [-14, -9]
            : [-19, -35]
          : [-24, -20];
    const toolHand = local(dx + contact[0], dy + contact[1]);
    const lead = local(
      -width - (id === "underwear" ? 4 * abs(stroke) * a : 0),
      id === "underwear" ? -21 : id === "custom-hilt" ? 3 : id === "keychain" ? -3 : 1,
    );
    const trail = local(
      width + (id === "underwear" ? 4 * abs(stroke) * a : 0),
      id === "underwear" ? -21 : id === "keychain" ? 10 : 4,
    );
    const hold = bell(0.005, 0.08, 0.56, 0.67, u);
    let near = blend([731, 211], blend(lead, toolHand, id === "underwear" ? 0 : a), hold);
    let far = blend([791, 202], trail, hold);
    const handle = selling ? bell(0.57, 0.674, 0.77, 0.867, u) : 0;
    near = blend(near, [bagX - 32, bagY + 1], handle);
    far = blend(far, [bagX + 9, bagY - 26], handle);
    near = blend(near, [723 + 12 * sin(40 * t), 103 + 6 * cos(30 * t)], wave);
    if (pair) far = blend(far, [817, 115 + 65 * ease(0.61, 0.674, u)], bell(0.565, 0.605, 0.65, 0.688, u));
    const nod = 2.2 * sin(2 * t) + 4 * lean + 6 * test - 5 * pass + 2 * stroke * a - 6 * wave;
    const pose = POSES.workAtDesk({
      breath: sin(t * 2.9),
      sway: cos(t * 3.1),
      reach: lean,
      lean,
      nod,
      follow: 0.32 * test + 0.42 * wave,
      near: hand(near),
      far: hand(far),
    });
    drawPose(pose);
    const spark = bell(0.13, 0.165, 0.29, 0.32, u) * Number(id === "keychain" || id === "custom-hilt");
    show(el("sparks"), spark > 0);
    if (spark > 0) sparks.forEach((g, j) => {
      const angle = -0.31 - j * 0.28,
        d = (t * 4 + 0.137 * j) % 1;
      const x = dx + d * 44 * cos(angle),
        y = dy + d * 44 * sin(angle) + 9 * d * d;
      set(g, "d", "M" + r2(x) + " " + r2(y) + "l" + r2(8 * cos(angle)) + " " + r2(8 * sin(angle)));
      alpha(g, spark * (1 - d));
    });
    shine.forEach((n, j) => {
      const f = clip((u - 0.31 - j * 0.022) / 0.104);
      alpha(n, sin(f * PI) ** 2);
      if (f === 0 || f === 1) return;
      move(n, xy(-32 + j * 12, -21 + sin(j * 3.1) * 25 - 12 * f) + rot(f * 70) + sc(0.4 + sin(f * PI) * 0.5));
    });
    if (selling) {
      const bagAlpha = u < 0.767 ? bagT : 0;
      const pairAlpha = pair ? bell(0.56, 0.6, 0.626, 0.665, u) : 0;
      alpha(el("bag"), bagAlpha);
      alpha(el("pair"), pairAlpha);
      if (bagAlpha) move(el("bag"), xy(bagX, bagY) + rot(bagRot) + sc(bagSize));
      if (pairAlpha) move(el("pair"), xy(819, 131 + 60 * ease(0.6, 0.68, u)) + rot(-18));
      buyer(turn, u, t, bagX, bagY);
    }
  };
}
