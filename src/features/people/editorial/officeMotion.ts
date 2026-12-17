export const OFFICE_CYCLE = 9.6;

export function phase(a: number, b: number, t: number) {
  return Math.max(0, Math.min(1, (t - a) / (b - a)));
}

export function ease(a: number, b: number, t: number) {
  const x = phase(a, b, t);
  return x * x * (3 - 2 * x);
}

export const pulse = (a: number, b: number, c: number, d: number, t: number) => ease(a, b, t) * (1 - ease(c, d, t));

export function typingGesture(t: number) {
  const angle = (2 * Math.PI * t) / OFFICE_CYCLE;
  const typing =
    pulse(0.15, 0.43, 4.07, 4.28, t) * (1 - 0.68 * pulse(1.63, 1.77, 1.83, 1.99, t) - 0.8 * pulse(3.04, 3.11, 3.19, 3.3, t));
  const press = pulse(4.42, 4.53, 4.55, 4.68, t);
  return {
    typing,
    press,
    reach: pulse(4.1, 4.44, 4.85, 5.31, t),
    follow: pulse(4.52, 5.75, 7.64, 8.85, t),
    nod: typing * (1.1 * Math.cos(9.3 * t) + Math.sin(15 * t) * 0.3) + press * 1.1,
    breath: Math.sin(3 * angle + 0.4),
    sway: Math.sin(2 * angle + 0.6),
    nearTap: typing * (0.5 + 0.5 * Math.sin(t * 24)),
    farTap: typing * (0.5 - 0.5 * Math.sin(t * 25)),
  };
}

// I nodi sono risolti una sola volta, localmente alla scena.
export function officeLayers(root: SVGSVGElement) {
  const parts = new Map(Array.from(root.querySelectorAll<SVGElement>("[id]"), (node) => [node.id, node]));
  function set(name: string, key: string, value: string | number) {
    const node = parts.get("rd-" + name)!;
    if (node.getAttribute(key) !== String(value)) node.setAttribute(key, String(value));
  }
  return {
    set,
    move: (name: string, value: string) => set(name, "transform", value),
    alpha: (name: string, opacity: number) => set(name, "opacity", opacity),
  };
}
export type OfficeLayers = ReturnType<typeof officeLayers>;
