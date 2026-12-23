import { setSvgAttribute as set } from "../svgAttribute";
import { bindTranslation } from "../svgTranslation";
import { bindDeskPose } from "../applyTypingPose";
import { backgroundLayer, ease, particleLayer, phase, pulse as bell } from "../sceneMotion";
import type { WorkshopSetup } from "./workshopModel";
import { workshopGesture } from "./workshopGesture";

const { sin, cos, pow, PI } = Math;
const tau = 2 * PI;
const r2 = (x: number) => Math.round(x * 100) / 100;
const xy = (x: number, y: number) => `translate(${x} ${y})`;
const rot = (angle: number, x = 0, y = 0) => `rotate(${angle} ${x} ${y})`;
const sc = (x: number, y = x) => `scale(${x} ${y})`;
type Part = SVGElement | undefined | null;
const move = (node: Part, value: string) => set(node, "transform", value);
const alpha = (node: Part, value: number) => set(node, "opacity", r2(value));

function bindRoom(root: SVGSVGElement, el: (id: string) => Part) {
  const sea = Array.from(root.querySelectorAll<SVGRectElement>("#of-tide rect"),
    node => ({ node, shift: bindTranslation(node) }));
  const motes = Array.from(root.querySelectorAll<SVGCircleElement>("#of-dust circle"),
    node => ({ node, shift: bindTranslation(node) }));
  const bars = root.querySelectorAll<SVGElement>("#of-music rect");
  const steam = root.querySelectorAll<SVGElement>("#of-steam path");
  return (t: number) => {
    const a = (t * tau) / 16;
    move(el("beam"), sc(cos(a * 2), 1));
    alpha(el("light"), 0.32 + 0.67 * pow(sin(a * 2), 8));
    move(
      el("ferry"),
      xy(-28 + ((t * 13 + 131) % 260), 181 + 1.5 * sin(a * 7)) + rot(2 * sin(a * 4)),
    );
    move(el("hanging"), rot(sin(a * 3) * 0.65, 708, 1));
    sea.forEach(({ node, shift }, i) => {
      alpha(node, 0.49 + 0.43 * cos(a * 6 + i));
      shift(6 * sin(a * 4 - i * 0.38), 0);
    });
    motes.forEach(({ node, shift }, i) => {
      const k = i * 4.79;
      shift(9 * cos(a * 2 + k) + 5 * sin(a + k), 14 * sin(a * 2 + i));
      alpha(node, 0.12 + 0.59 * pow(0.5 + 0.5 * sin(a * 3 + i * 8), 4));
    });
    bars.forEach((n, i) => {
      const h = 7 + 21 * pow(sin(t * 4.3 + i * 0.55) * 0.76 + 0.24 * cos(t * 7 + i), 2);
      set(n, "height", h);
      set(n, "y", 171 - h);
    });
    move(el("disc"), xy(1115, 118) + rot(t * 81));
    steam.forEach((n, i) => {
      const u = (t * 0.46 + i * 0.5) % 1;
      alpha(n, 0.39 * sin(PI * u));
      move(n, xy(sin(u * 5) * 4, 6 - 22 * u));
    });
  };
}

export function bindWorkshop(root: SVGSVGElement, setup: WorkshopSetup) {
  const parts = new Map(
    Array.from(root.querySelectorAll<SVGElement>("[id]"), (node) => [node.id, node]),
  );
  const el = (id: string) => parts.get("of-" + id);
  const room = backgroundLayer(bindRoom(root, el));
  if (setup.task === "empty") return room;
  const actor = bindDeskPose(root);
  const sparks = particleLayer(root.querySelectorAll("#of-chips path"));
  const wisps = particleLayer(root.querySelectorAll("#of-smoke path"));
  const polish = particleLayer(root.querySelectorAll("#of-polish use"));
  const stick = root.querySelector<SVGGElement>("#of-handpiece .sport-glow");
  const lamp = el("solder"),
    flash = el("radiance"),
    screen = el("trace"),
    goggles = el("goggles");
  return (t: number) => {
    room(t);
    const {
      pose,
      u,
      idle,
      fault,
      near,
      far,
      on,
      spark,
      charge,
      glint,
      plate,
      toolAngle,
      toolOpacity,
      bat,
      batteryOpacity,
      cup,
      tip,
      status,
      needle,
    } = workshopGesture(setup, t);
    actor(pose);
    move(el("tea"), xy(cup[0], cup[1]) + rot(cup[2]) + xy(-987, -173));
    if (setup.task === "wear") {
      move(el("cloth"), xy(far[0] + 10, far[1] + 13) + rot(toolAngle));
      alpha(el("cloth"), plate);
    }
    if (setup.task === "sword") {
      move(el("handtool"), xy(...near) + rot(toolAngle));
      alpha(el("handtool"), toolOpacity);
      move(lamp, xy(...tip));
    }
    if (el("battery")) {
      move(
        el("battery"),
        xy(...bat) + rot((setup.task === "prepare" ? 90 : 0) + 10 * sin(u * tau)),
      );
      alpha(el("battery"), batteryOpacity);
      set(el("charge"), "fill", charge > 0.5 ? "#5bffbf" : "#ff5135");
    }
    alpha(el("damaged"), setup.task === "sword" ? 1 - ease(0.51, 0.68, u) : 0);
    alpha(el("scars"), setup.task === "wear" ? 1 - ease(0.12, 0.54, u) : 0);

    move(stick, sc(1, 0.113 + 0.887 * on));
    alpha(stick, ease(0, 0.26, on));
    alpha(flash, on * on * 0.73);
    alpha(el("bounce"), on * 0.87);
    set(el("contact"), "fill", status);
    set(el("ready"), "fill", status);
    set(screen, "stroke", status);
    set(goggles, "opacity", 0.16 + 0.68 * on + (spark ? 0.15 : 0));
    move(el("needle"), rot(needle, 24, 21));
    if (screen) {
      let wave = "";
      for (let i = 0; i < 34; i++) {
        const y =
          29 +
          sin(t * 5 + i * 0.25) * (fault ? 11 : idle ? 1 : 4) +
          sin(t * 9 + i * 0.9) * (fault ? 5 : idle ? 0 : 2);
        wave += (i ? "L" : "M") + (47 + i * 2) + " " + r2(y);
      }
      set(screen, "d", wave);
    }
    alpha(lamp, spark > 0 ? 1 - spark : 0);
    if (spark > 0)
      sparks((n, j) => {
        const a = -0.2 - (j % 11) * 0.271 + (j % 3) * 0.07,
          v = 30 + (j % 7) * 7.5;
        const d = spark * 1.52;
        const x = v * cos(a) * d,
          y = v * sin(a) * d + 32 * d * d;
        set(
          n,
          "d",
          "M" +
            r2(x) +
            " " +
            r2(y) +
            "l" +
            r2(8 * cos(a) * (1 - spark)) +
            " " +
            r2(9 * sin(a) * (1 - spark)),
        );
      });
    const smoke = bell(0.1, 0.2, 0.24, 0.39, u) + bell(0.55, 0.63, 0.684, 0.76, u);
    wisps((n, i) => {
      const p = (t * 1.25 + i * 0.3) % 1,
        x = 664 + 8 * sin(10 * p + i),
        y = 199 - 73 * p;
      set(n, "d", "M" + x + " " + y + "q" + 12 * cos(3 * p + i) + " -9 3 -19t-2 -18");
      alpha(n, 0.39 * sin(PI * p) * smoke);
    });
    polish((n, i) => {
      const p = phase(
        0,
        0.18,
        u - (setup.task === "sword" ? 0.72 : 0.39) - i * (setup.task === "sword" ? 0.023 : 0.103),
      );
      move(
        n,
        xy(683 + 252 * p, 198 + sin(i * 35) * 8) + sc(0.45 + 0.71 * sin(p * PI)) + rot(p * 70),
      );
      alpha(n, glint * pow(sin(p * PI), 2));
    });
  };
}
