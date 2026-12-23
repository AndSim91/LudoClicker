import { setSvgAttribute } from "../svgAttribute";
import { bindPromenade } from "../../harbor/promenadeMotion";
import type { ShowFrame } from "../DemoBout";
import { backgroundLayer, ease, pulse } from "../sceneMotion";
import { bindVisitor, PORT_CYCLE } from "./visitorMotion";

export function bindPort(root: SVGSVGElement, showFrame: ShowFrame) {
  const parts = new Map(
    Array.from(root.querySelectorAll<SVGElement>("[id]"), (node) => [node.id, node]),
  );
  const move = (id: string, value: string) =>
    setSvgAttribute(parts.get("pa-" + id), "transform", value);
  const visitors = Array.from(root.querySelectorAll<SVGGElement>("[data-visitor]"), bindVisitor);
  const harbor = bindPromenade(root, parts);
  const lamps = parts.get("pa-glow")?.querySelectorAll("use");

  const scenery = backgroundLayer(time => {
    const w = (2 * Math.PI * (time % PORT_CYCLE)) / PORT_CYCLE;
    harbor.draw(time, w);
    move("leaves", `translate(0 ${2 * Math.sin(5 * w)})`);

    move("fin-left", `translate(185 221) rotate(${-2.2 + 1.1 * Math.sin(6 * w)}) scale(.92 .98)`);
    move("fin-right", `translate(494 226) rotate(${2.5 + Math.cos(6 * w)}) scale(.91 .97)`);
    lamps?.forEach((lamp, i) =>
      lamp.setAttribute("opacity", String(0.82 + 0.16 * Math.sin(6 * w + i * 0.46))),
    );
  });
  function draw(time: number) {
    scenery(time);
    const t = time % PORT_CYCLE;
    const w = (2 * Math.PI * t) / PORT_CYCLE;
    move(
      "host",
      `translate(321 224) scale(1.52) rotate(${1.4 * Math.sin(5 * w)}) translate(0 -150)`,
    );
    move(
      "helper",
      `translate(387 225) scale(-1.38 1.38) rotate(${-1.5 * Math.sin(6 * w)}) translate(0 -150)`,
    );
    setSvgAttribute(parts.get("pa-scan"), "opacity", pulse(9, 9.5, 10.36, 10.67, t));
    move("scan", `translate(0 ${12 * ease(9.25, 10.55, t)})`);
    visitors.forEach((draw) => draw(t));

    // Un assalto ogni 1,5 s in piazza, ogni 1,2 s nel montaggio Social.
    showFrame(t + 0.63);
  }
  return { draw, disconnect: harbor.disconnect };
}
