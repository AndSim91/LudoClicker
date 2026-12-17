import { ease, pulse as bell } from "../sceneMotion";
import { type FindPart, clip, lerp, move, xy, rot, sc, alpha, set, show } from "./shopSvg";

const { abs, PI, cos, sin, sqrt, max } = Math;

export function bindBuyer(root: SVGSVGElement, el: FindPart) {
  const guests = Array.from(root.querySelectorAll("#bg-buyer [data-visitor]"), (n) => {
    const part = (name: string) => n.querySelector("." + name);
    return {
      n,
      torso: part("torso"),
      head: part("head"),
      body: part("body"),
      sleeve: part("sleeve"),
      near: part("near-arm"),
      far: part("far-arm"),
      legs: n.querySelectorAll(".leg"),
      feet: n.querySelectorAll(".shoe"),
    };
  });
  let current = -1;
  return (orderIndex: number, u: number, t: number, bx: number, by: number) => {
    if (!guests.length) return;
    const index = orderIndex % guests.length;
    if (current !== index) {
      current = index;
      guests.forEach((guest) => show(guest.n, false));
    }
    const p = guests[index];
    const walk = clip((u - 0.491) / 0.174),
      exit = clip((u - 0.852) / 0.148);
    const active = walk > 0.001 && exit < 0.999;
    show(p.n, active);
    show(el("bought"), active && u >= 0.767);
    show(el("hearts"), active);
    if (!active) return;
    const x = 1495 - 576 * walk + 576 * exit,
      s = 4.62,
      y = 377;
    const step = (((x - 919) / s) * PI) / 20;
    const moving = 1 - ease(0.627, 0.671, u) + ease(0.842, 0.88, u);
    const swing = cos(step) * 8 * moving;
    const dip = moving * 1.54 * abs(sin(step)) + 0.27 * sin(t * 3.6);
    const face = u < 0.849 ? -1 : 1;
    const turn = -1 + 2 * ease(0.822, 0.884, u);
    const lean = bell(0.62, 0.67, 0.769, 0.82, u);
    move(p.n, xy(x, y) + sc(s));
    move(p.body, sc(face, 1) + xy(0, -150));
    move(p.torso, xy(0, -dip) + rot(2 * moving + 3 * lean, 0, 126));
    move(p.head, rot(sin(t * 3) * 4 + 6 * lean, 0, 102));
    for (let j = 0; j < 2; j++) {
      const sign = j === 0 ? 1 : -1;
      const foot = sign * (swing + 4.4 * (1 - moving));
      const lift = 5 * moving * max(0, sin(step) * sign);
      set(
        p.legs[j],
        "d",
        "M" +
          sign * 2 +
          " " +
          (126 - dip) +
          "L" +
          (foot * 0.5 + lift) +
          " " +
          (136 - 0.5 * lift) +
          "L" +
          foot +
          " " +
          (148 - lift),
      );
      set(p.feet[j], "d", "M" + (foot - 2) + " " + (149 - lift) + "l6 " + 0.6 * lift);
    }
    const reach = bell(0.674, 0.758, 0.774, 0.85, u);
    const hx = face * turn * lerp(3 + swing * 0.81, 16.9, reach),
      hy = lerp(122 - abs(swing) * 0.2 - 6 * ease(0.768, 0.827, u), 102.2, reach);
    const dx = hx + 4,
      dy = hy - 107,
      d = Math.hypot(dx, dy),
      off = sqrt(max(0, 11.3 ** 2 - d * d * 0.25));
    const ex = -4 + dx * 0.5 - (off * dy) / d,
      ey = 107 + dy * 0.5 + (off * dx) / d;
    set(p.far, "d", "M5 108L" + (6 - swing * 0.63) + " 116L" + (7 - swing) + " 123");
    set(p.near, "d", "M-4 107L" + ex + " " + ey + "L" + hx + " " + hy);
    set(p.sleeve, "d", "M-4 107L" + lerp(-4, ex, 0.56) + " " + lerp(107, ey, 0.56));
    // Al passaggio della borsa il manico segue il polso del cliente, anche mentre si gira.
    const g = clip((u - 0.766) / 0.032);
    const a = ((3 * lean + 2 * moving) * PI) / 180;
    const handleX = x + face * s * (hx * cos(a) - (hy - 126) * sin(a)),
      handleY = y + s * (-24 - dip + hx * sin(a) + (hy - 126) * cos(a));
    move(
      el("bought"),
      xy(lerp(bx, handleX, g), lerp(by, handleY + 26, g)) +
        rot(10 * sin(t * 14) * moving + 5 * reach) +
        sc(0.97),
    );
    const up = clip((u - 0.72) / 0.14);
    move(el("hearts"), xy(x - 54, 96 - up * 45) + rot(-14) + sc(0.7 + up * 0.5));
    alpha(el("hearts"), sin(PI * up));
  };
}
