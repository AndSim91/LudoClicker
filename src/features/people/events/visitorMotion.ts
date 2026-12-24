import { setSvgAttribute as set } from "../svgAttribute";
import { ease, phase, pulse } from "../sceneMotion";

export const PORT_CYCLE = 24;

// Le due visite alla posizione 1035 si alternano. La terza persona resta più in fondo.
export const visits = [
  {
    needs: null,
    shirt: "#dc6841",
    shade: "#9e4439",
    pack: "#104964",
    hair: "cap",
    scale: 1.6,
    from: 1244,
    stop: 972,
    y: 266,
    delay: -10,
    walk: 3.45,
    stay: 16.9,
    phone: 1,
  },
  {
    needs: "presentation",
    shirt: "#418992",
    shade: "#135168",
    pack: "#e09a47",
    hair: "bun",
    scale: 1.42,
    from: 1244,
    stop: 1035,
    y: 253,
    delay: 12.2,
    walk: 3.3,
    stay: 7.3,
    phone: 0,
  },
  {
    needs: "qr",
    shirt: "#f5b04f",
    shade: "#ce623b",
    pack: "#294e72",
    hair: "tail",
    scale: 1.49,
    from: -40,
    stop: 245,
    y: 261,
    delay: 3.98,
    walk: 4.4,
    stay: 14.9,
    phone: 0.72,
  },
  {
    needs: "arena",
    shirt: "#d2ded0",
    shade: "#768797",
    pack: "#35617b",
    hair: "cap",
    scale: 1.48,
    from: 1260,
    stop: 1120,
    y: 254,
    delay: 15.9,
    walk: 3.5,
    stay: 14.3,
    phone: 0,
  },
  {
    needs: "lit",
    shirt: "#bf5b5e",
    shade: "#903b48",
    pack: null,
    hair: "bun",
    scale: 1.24,
    from: 1264,
    stop: 1035,
    y: 273,
    delay: 0.2,
    walk: 3.45,
    stay: 7,
    phone: 1,
  },
  {
    needs: "sides",
    shirt: "#288a9b",
    shade: "#175274",
    pack: "#b55537",
    hair: "cap",
    scale: 1.25,
    from: -40,
    stop: 90,
    y: 253,
    delay: 10.45,
    walk: 3.4,
    stay: 17.1,
    phone: 0,
  },
] as const;

// La sosta e la scansione usano lo stesso orologio. I piedi avanzano in base alla distanza percorsa.
export function bindVisitor(root: SVGGElement) {
  const i = Number(root.dataset.visitor);
  const { from, stop, y, delay, walk, stay, phone, scale } = visits[i];
  const body = root.querySelector(".body")!,
    torso = root.querySelector(".torso")!,
    head = root.querySelector(".head")!;
  const legs = root.querySelectorAll(".leg"),
    shoes = root.querySelectorAll(".shoe");
  const far = root.querySelector(".far-arm")!,
    near = root.querySelector(".near-arm")!,
    sleeve = root.querySelector(".sleeve")!;
  const screen = root.querySelector(".phone");
  let lastX: number | undefined, lastFacing: number | undefined;
  let lastSwing: number | undefined, lastRaise: number | undefined;
  let standing = false;
  return (time: number) => {
    const t = (time + PORT_CYCLE - delay) % PORT_CYCLE;
    const end = walk + stay;
    const x = from + (stop - from) * (phase(0, walk, t) - phase(end, end + walk, t));
    // Anche nelle viste panoramiche si entra ed esce dietro ai tronchi.
    if (x <= -34 || x >= 1234) {
      if (!root.hasAttribute("display")) root.setAttribute("display", "none");
      return;
    }
    if (root.hasAttribute("display")) root.removeAttribute("display");
    if (x !== lastX) {
      root.setAttribute("transform", `translate(${x} ${y}) scale(${scale})`);
      lastX = x;
    }
    const moving = 1 - phase(walk - 0.2, walk, t) + phase(end, end + 0.2, t);
    // Piega le ginocchia e cambia verso a metà giro. Interpolare la scala
    // da 1 a -1 farebbe sparire la figura nel fotogramma centrale.
    const turn = ease(end - 0.22, end + 0.04, t);
    const facing = Math.sign(stop - from) * (turn < 0.5 ? 1 : -1);
    if (facing !== lastFacing) {
      body.setAttribute("transform", `scale(${facing} 1) translate(0 -150)`);
      lastFacing = facing;
    }
    const swing = ((from - x) * Math.PI) / 22;
    const w = (time * Math.PI) / 2 + i;
    const stride = moving ? Math.sin(swing) : 0;
    const dip = moving * 1.9 * Math.abs(stride) + 0.32 * Math.sin(w) - 6 * turn * (1 - turn);
    const a = moving ? moving * 9.1 * Math.cos(swing) : 0;
    for (let j = 0; j < 2; j++) {
      const side = j === 0 ? 1 : -1;
      const foot = (a + 4.4 * (1 - moving)) * side;
      const rise = moving * Math.max(0, side * stride) * 5;
      legs[j].setAttribute(
        "d",
        `M${side * 2} ${126 - dip}L${foot * 0.5 + rise} ${136 - rise * 0.5}L${foot} ${148 - rise}`,
      );
      if (moving || !standing) set(shoes[j], "d", `M${foot - 2} ${149 - rise}l6 ${0.6 * rise}`);
    }
    standing = moving === 0;
    const raise = phone * pulse(walk + 0.6, walk + 1.17, end - 1, end - 0.52, t);
    torso.setAttribute("transform", `translate(0 ${-dip}) rotate(${1.7 * moving} 0 126)`);
    head.setAttribute("transform", `rotate(${2 * Math.sin((w * 5) / 6) + 6 * raise} 0 102)`);
    // Durante la sosta braccia e telefono seguono già il respiro del busto.
    if (a === lastSwing && raise === lastRaise) return;
    lastSwing = a;
    lastRaise = raise;
    const handX = 3 + a * (1 - raise) + 13 * raise,
      handY = 124 - 22 * raise - Math.abs(a) * 0.23;
    set(far, "d", `M4 108L${5 - a * 0.55} 116L${8 - a + 5 * raise} ${124 - 18 * raise}`);
    set(
      near,
      "d",
      `M-4 107L${-5 + a * 0.54 + 10 * raise} ${117 - 2 * raise}L${handX} ${handY}`,
    );
    set(sleeve, "d", `M-4 107L${-4.4 + a * 0.22 + 4.8 * raise} ${111.6 - raise}`);
    set(screen, "transform", `translate(${handX} ${handY}) rotate(7)`);
    set(screen, "opacity", String(ease(0.1, 0.45, raise)));
  };
}
