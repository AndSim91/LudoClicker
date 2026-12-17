import type { ShowFrame } from "../DemoBout";
import { ease, pulse } from "../sceneMotion";
import { bindVisitor, PORT_CYCLE } from "./visitorMotion";

export function bindPort(root: SVGSVGElement, showFrame: ShowFrame) {
  const parts = new Map(
    Array.from(root.querySelectorAll<SVGElement>("[id]"), (node) => [node.id, node]),
  );
  const move = (id: string, value: string) =>
    parts.get("pa-" + id)?.setAttribute("transform", value);
  const visitors = Array.from(root.querySelectorAll<SVGGElement>("[data-visitor]"), bindVisitor);
  const birds = parts.get("pa-skybirds")!.querySelectorAll("path");
  const stars = parts.get("pa-ripples")!.querySelectorAll("use");
  const lamps = parts.get("pa-glow")?.querySelectorAll("use");
  const cable = parts.get("pa-lift")!.firstElementChild!;

  return (time: number) => {
    const t = time % PORT_CYCLE;
    const w = (2 * Math.PI * t) / PORT_CYCLE;
    const lift = 84 + 19 * Math.sin(w);
    move("lift", `translate(803 ${lift})`);
    cable.setAttribute(
      "d",
      `M-5 -12V${31 - lift}L0 ${25 - lift}L5 ${31 - lift}V-12M0 ${25 - lift}V-12`,
    );
    move("leaves", `translate(0 ${2 * Math.sin(5 * w)})`);
    move(
      "sail",
      `translate(${((time * 58 + 694) % 2784) - 784} ${173 + 2 * Math.sin(9 * w)}) rotate(${4 * Math.sin(11 * w)})`,
    );
    parts.get("pa-beacon")!.setAttribute("opacity", String(0.44 + 0.55 * Math.cos(w * 3) ** 8));
    stars.forEach((star, i) =>
      star.setAttribute(
        "opacity",
        String((0.5 + 0.5 * Math.cos(w * (11 + (i % 6)) + i * 4.7)) ** 4),
      ),
    );
    birds.forEach((bird, i) => {
      const x =
        ((time * 28 * (1 + (i % 2)) + i * 431 + 760) % 2688) - 744;
      const y = 26 + 10 * (i % 3) + 7 * Math.sin(w * 3 + 2 * i);
      const a = -5 - 4.9 * Math.sin(17 * w + i * 0.8);
      bird.setAttribute("transform", `translate(${x} ${y}) scale(${0.49 + (i % 3) * 0.16})`);
      bird.setAttribute("d", `M-15 ${a}Q-7 ${a - 2} 0 0Q7 ${a - 2} 15 ${a}`);
    });

    move("fin-left", `translate(185 221) rotate(${-2.2 + 1.1 * Math.sin(6 * w)}) scale(.92 .98)`);
    move("fin-right", `translate(494 226) rotate(${2.5 + Math.cos(6 * w)}) scale(.91 .97)`);
    lamps?.forEach((lamp, i) =>
      lamp.setAttribute("opacity", String(0.82 + 0.16 * Math.sin(6 * w + i * 0.46))),
    );
    move(
      "host",
      `translate(321 224) scale(1.52) rotate(${1.4 * Math.sin(5 * w)}) translate(0 -150)`,
    );
    move(
      "helper",
      `translate(387 225) scale(-1.38 1.38) rotate(${-1.5 * Math.sin(6 * w)}) translate(0 -150)`,
    );
    parts.get("pa-scan")?.setAttribute("opacity", String(pulse(9, 9.5, 10.36, 10.67, t)));
    move("scan", `translate(0 ${12 * ease(9.25, 10.55, t)})`);
    visitors.forEach((draw) => draw(t));

    // Un assalto ogni 1,5 s in piazza, ogni 1,2 s nel montaggio Social.
    showFrame(t + 0.63);
  };
}
