import { ease, phase, pulse, type OfficeLayers } from "./officeMotion";

const lines = [
  { start: 0.31, end: 1.68, width: 160 },
  { start: 1.92, end: 3.06, width: 142 },
  { start: 3.24, end: 4.13, width: 103 },
];

export function bindMail(root: SVGSVGElement, layers: OfficeLayers) {
  const masks = root.querySelectorAll(".rd-reveal");
  return (t: number) => {
    const sent = pulse(4.51, 4.75, 8.69, 9.11, t);
    layers.alpha("letter", 1 - sent);
    layers.alpha("sent", sent);
    layers.move("sent", `translate(0 ${7 * (1 - sent)})`);
    layers.move("send", `translate(169 107) scale(${1 + 0.17 * pulse(4.05, 4.38, 4.51, 4.69, t)}) translate(-169 -107)`);
    let cursor = 0,
      row = 0;
    lines.forEach(({ start, end, width }, i) => {
      const advance = (Math.floor(phase(start, end, t) * 24) / 24) * width * (1 - ease(4.45, 4.76, t));
      const size = String(advance > 0 ? advance + 6 : 0);
      if (masks[i].getAttribute("width") !== size) masks[i].setAttribute("width", size);
      if (t > start && t < 4.7) {
        cursor = advance;
        row = i;
      }
    });
    layers.move("cursor", `translate(${22 + cursor} ${69 + 11 * row})`);
    layers.alpha("cursor", t < 4.24 ? (Math.sin(13 * t) > -0.3 ? 1 : 0.2) : 0);
  };
}
