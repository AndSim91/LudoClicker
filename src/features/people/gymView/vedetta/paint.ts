import { backgroundLayer, ease } from "../../sceneMotion";
import { sceneQuality } from "../../../../shared/graphicsQuality";
import { createBrush, ink, type Brush } from "./brush";
import { vedettaPose, scale, type Pose } from "./pose";
import { rock } from "./route";
import { face, tail } from "./face";
import { leg, frontal, hands } from "./limbs";
const { sin, cos } = Math;
function coast({ c, light, dot, done }: Brush, t: number, particles: number) {
  c.save();
  c.globalCompositeOperation = "screen";
  const gold = 0.25 + 0.04 * sin(t * 4.44) + 0.05 * cos(t * 1.72);
  light(75, 640, 35, "rgba(255,163,39," + gold + ")", "rgba(255,120,21,0)");
  for (let i = 0; i < 5; i++) {
    const a = i * 19.7 + t * (0.74 + 0.08 * i),
      x = 75 + 16 * cos(a) + 6 * sin(3 * a),
      y = 640 + 10 * sin(2 * a) + 9 * cos(a * 0.7);
    c.globalAlpha = 0.52 * Math.pow(0.5 + 0.5 * cos(a * 3.1), 2);
    dot(x, y, 0.76, 0.62, "#ffecb6");
  }
  for (const [x, y, delay, h, n] of [
    [121, 712, 0, 9, 10],
    [198, 743, 1.3, 14, 15],
    [276, 757, 2.4, 10, 9],
  ]) {
    const u = ((t + delay) % 3.9) / 3.9;
    for (let i = 0; i < Math.round(n * particles); i++) {
      const k = u * 4.1 - 0.017 * i;
      if (k < 0 || k > 1) continue;
      c.globalAlpha = 0.85 * sin(k * Math.PI);
      const drift = sin(12.37 * i + delay) * 18;
      const py = y - (h * 0.58 + h * 0.48 * sin(i * 1.76)) * 4 * k * (1 - k);
      dot(
        x + drift * k + 4 * cos(i),
        py,
        0.55 + (i % 3) * 0.25,
        1.45 - k * 0.56,
        i % 3 ? "#e7fffe" : "#7fe4fe",
        null,
        0,
        drift * 0.045,
      );
    }
    c.globalAlpha = 0.48 * Math.pow(1 - u, 3);
    dot(x, y, 7 + u * 28, 1.2, "#acffff");
  }
  done();
}

function medallion(
  { c, local, light, dot, path, done }: Brush,
  mark: HTMLImageElement,
  { x, y, rotation: rot, shine, size: s, tilt: flat }: Pose["medal"],
) {
  if (s < 0.01) return;
  local(x, y, rot, s, s * flat);
  if (shine > 0.01) light(0, 0, 15, "rgba(255,195,66," + 0.6 * shine + ")", "rgba(255,170,41,0)");
  dot(0, -5.7, 1.35, 1.82, "#554424", "#ffcc65", 0.86);
  dot(0, 0.55, 5.6, 5.95, "#a55914", ink, 1.08);
  dot(0, 0, 5.6, 5.6, "#ffd56b", "#fff7cc", 0.56);
  dot(0, 0, 4.52, 4.52, "#133752", "#865118", 0.43);
  if (mark.naturalWidth) c.drawImage(mark, -3.45, -3.85, 6.9, 7.7);
  else path("M0-3.4Q.9 1 3 2L0 1.5L-3 2Q-.8 .7 0-3.4", "#fff0d6");
  if (shine > 0.035) {
    local(3.4, -3.8, 0.26, shine);
    path("M0-8L1-1L7 0L1 1L0 8L-1 1L-7 0L-1-1Z", "#ffffea");
    done();
  }
  done();
}
function shadow({ c, done, dot }: Brush, { x, y, paws, hold, air }: Pose) {
  c.save();
  c.globalAlpha = 0.95 - air * 0.82;
  for (let j = -49; j < 52; j += 3)
    dot(j, (rock(x + j * scale) - y) / scale - 1.6, 8.5, 4.8, "rgba(3,10,24,.2)");
  for (const l of paws)
    if (l.rise < 1 && !(l.foreleg && hold > 0.1))
      dot(
        l.footX,
        (rock(x + scale * l.footX) - y) / scale + (l.near ? -1 : -8.5),
        15,
        3.8,
        "rgba(0,5,16,.6)",
      );
  done();
}

export const shore = { x: 0, y: 540, width: 360, height: 270 };

// Solo acqua e bagliori cambiano risoluzione. La figura e l'area cliccabile
// conservano sempre le stesse coordinate, anche durante il cambio di qualità.
function bindCoast(c: CanvasRenderingContext2D) {
  const layer = document.createElement("canvas");
  const ctx = layer.getContext("2d");
  if (!ctx) return () => {};
  const brush = createBrush(ctx);
  let scale = -1;
  const update = (t: number) => {
    ctx.clearRect(shore.x, shore.y, shore.width, shore.height);
    coast(brush, t, sceneQuality().particles);
  };
  let draw = backgroundLayer(update);
  return (t: number) => {
    const density = sceneQuality().scale;
    if (!density) return;
    if (density !== scale) {
      scale = density;
      layer.width = Math.round(c.canvas.width * scale);
      layer.height = Math.round(c.canvas.height * scale);
      const ratio = layer.width / shore.width;
      ctx.setTransform(ratio, 0, 0, ratio, 0, -shore.y * ratio);
      draw = backgroundLayer(update);
    }
    draw(t);
    c.drawImage(layer, shore.x, shore.y, shore.width, shore.height);
  };
}

export function bindVedetta(c: CanvasRenderingContext2D, mark: HTMLImageElement) {
  const brush = createBrush(c);
  const water = bindCoast(c);
  const { local, done, cluster } = brush;
  const resolution = c.canvas.width / shore.width;
  c.setTransform(resolution, 0, 0, resolution, 0, -shore.y * resolution);
  c.lineJoin = "round";
  c.lineCap = "round";
  return (seconds: number) => {
    const pose = vedettaPose(seconds);
    const { x, y, t, paws, turnDepth, hold, side, medal } = pose;
    c.clearRect(shore.x, shore.y, shore.width, shore.height);
    water(t);
    local(x, y, 0, scale);
    if (sceneQuality().particles) shadow(brush, pose);
    if (medal.layer === "ground") medallion(brush, mark, medal);
    tail(brush, pose);

    // Nel cambio di direzione le zampe passano davanti o dietro il petto.
    const frontView = 1 - ease(0.13, 0.74, side);
    const palms = ease(0.07, 0.84, hold);
    const active = hold > 0.21;
    leg(brush, pose, 2);
    if (!active && turnDepth <= 0.808) leg(brush, pose, 3);
    if (frontView > 0.52) leg(brush, pose, 0);
    cluster(["back", "backFur", "backLight", "belly", "breast", "chest"], pose.torso);
    frontal(brush, frontView);
    if (frontView <= 0.52) leg(brush, pose, 0);
    if (!active && turnDepth > 0.808) leg(brush, pose, 3);
    if (!active) leg(brush, pose, 1);
    else {
      hands(brush, paws[3], 1, palms, false);
      hands(brush, paws[1], -1, palms, false);
    }
    if (medal.layer === "paws") medallion(brush, mark, medal);
    if (active) {
      hands(brush, paws[3], 1, palms, true);
      hands(brush, paws[1], -1, palms, true);
    }
    local(pose.headX, pose.headY, pose.nod);
    face(brush, pose);
    done();
    if (medal.layer === "mouth") medallion(brush, mark, medal);
    done();
    return pose;
  };
}
