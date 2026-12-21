/** Anche riscrivere lo stesso attributo può invalidare la grafica SVG. */
export function setSvgAttribute(node: Element | null | undefined, key: string, value: string | number) {
  if (!node) return;
  const text = String(value);
  if (node.getAttribute(key) !== text) node.setAttribute(key, text);
}
