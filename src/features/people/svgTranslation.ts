/** Per gli elementi che si spostano soltanto, riusa la stessa traslazione SVG
 * senza costruire e analizzare una stringa a ogni fotogramma. */
export function bindTranslation(node: SVGGraphicsElement) {
  const transform = node.ownerSVGElement?.createSVGTransform?.();
  if (!transform) {
    return (x: number, y: number) => node.setAttribute("transform", `translate(${x} ${y})`);
  }
  node.transform.baseVal.initialize(transform);
  return (x: number, y: number) => transform.setTranslate(x, y);
}
