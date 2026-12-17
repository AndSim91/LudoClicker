import type { Point } from "../athleteShape";
import { ease, phase, pulse, type OfficeLayers } from "./officeMotion";

function arc(a: Point, b: Point, c: Point, d: Point, u: number): Point {
  const v = 1 - u;
  const at = (i: number) => a[i] * v * v * v + 3 * b[i] * v * v * u + 3 * c[i] * v * u * u + d[i] * u * u * u;
  return [at(0), at(1)];
}

// Il bordo dell'aeroplano segue la tangente delle tre curve, fino alla Lanterna.
function toHarbor(u: number): Point {
  const t = Math.max(0, Math.min(1, u));
  if (t < 0.38) return arc([641, 173], [687, 162], [689, 64], [782, 66], t / 0.38);
  if (t < 0.72) return arc([782, 66], [850, 67], [862, 154], [930, 105], (t - 0.38) / 0.34);
  return arc([930, 105], [977, 71], [942, 40], [916, 30], (t - 0.72) / 0.28);
}

function toPhone(u: number): Point {
  return arc([647, 176], [714, 46], [757, 65], [788, 132], Math.min(1, Math.max(0, u)));
}

function foldWings(u: number, { move, set }: OfficeLayers, flight: (u: number) => Point, amplitude: number) {
  const [x, y] = flight(u);
  const [px, py] = flight(u - 0.003);
  const [nx, ny] = flight(u + 0.003);
  const angle = (Math.atan2(ny - py, nx - px) * 180) / Math.PI;
  const size = (0.24 + ease(0, 0.16, u) * amplitude) * (1 - 0.83 * ease(0.41, 1, u));
  move("flyer", `translate(${x} ${y}) rotate(${angle}) scale(${size})`);
  const roll = 0.71 + Math.sin(u * 13 + 0.4) * 0.16 - 0.37 * ease(0.48, 0.73, u) + 0.45 * ease(0.78, 0.96, u);
  const project = (a: number, b: number, h: number): Point => [
    a - 0.26 * (b * Math.sin(roll) + h * Math.cos(roll)),
    b * Math.cos(roll) - h * Math.sin(roll),
  ];
  const tip = project(39, 0, 0),
    base = project(-20, 0, 1),
    keel = project(-13, 0, -13 * ease(0.01, 0.15, u));
  const tilt = 1.4 * Math.sin(17 * u);
  set("wing-a", "d", `M${tip}L${project(-37, -24, 5 + tilt)} ${base}Z`);
  set("keel", "d", `M${tip}L${keel} ${base}Z`);
  set("fold", "d", `M${tip}L${keel} ${project(-12, 1, 1)}Z`);
  set("wing-b", "d", `M${tip}L${base} ${project(-37, 24, 5 - tilt)}Z`);
  set("crease", "d", `M${base}L${tip}`);
}

export function bindPaperFlight(root: SVGSVGElement, layers: OfficeLayers, social: boolean) {
  const flight = social ? toPhone : toHarbor;
  const target = flight(1);
  const duration = social ? 1.08 : 3.84;
  const launch = social ? 6.23 : 4.54;
  const sparks = root.querySelectorAll<SVGCircleElement>("#rd-wake circle");
  const stars = root.querySelectorAll("#rd-wake use");
  return (seconds: number) => {
    // Conserva il ritmo delle pieghe e della scia anche nel breve volo verso il telefono.
    const t = 4.54 + ((seconds - launch) * 3.84) / duration;
    const u = 1 - (1 - phase(4.54, 8.38, t)) ** 1.39;
    const visibility = pulse(4.5, 4.77, 8.04, 8.41, t);
    const wake = pulse(4.61, 4.84, 8.22, 8.71, t);
    const flash = pulse(7.98, 8.35, 8.41, 8.96, t);
    layers.alpha("flyer", visibility);
    layers.alpha("wake", wake);
    layers.alpha("flash", flash);
    if (flash) layers.move("flash", `translate(${target}) rotate(${100 * flash}) scale(${0.6 + 0.65 * flash})`);
    if (visibility) foldWings(u, layers, flight, social ? 0.5 : 0.73);
    if (!wake) return;
    sparks.forEach((node, i) => {
      const p = (i + 1) / sparks.length;
      const at = u - (0.03 + p * (social ? 0.36 : 0.206)) * (1 - 0.44 * ease(0.7, 1, u));
      const [x, y] = flight(at);
      node.setAttribute("cx", String(x + Math.sin(i * 77) * p * 6));
      node.setAttribute("cy", String(y + Math.sin(11 * t + i * 14) * p * 10 + p * 8));
      node.setAttribute("opacity", String(at < 0 ? 0 : 0.96 * (1 - p * p)));
      node.setAttribute("r", String(1.3 + 0.74 * Math.sin(7 * t + i * 23)));
    });
    stars.forEach((node, i) => {
      const p = (i + 1) * 0.067;
      const [x, y] = flight(u - p);
      node.setAttribute(
        "transform",
        `translate(${x} ${y + 8 * Math.sin(i * 7) + 4}) rotate(${t * 130}) scale(${0.57 + 0.41 * Math.sin(8 * t + i * 4)})`,
      );
      node.setAttribute("opacity", String(u < p ? 0 : 1 - p * 3.1));
    });
  };
}
