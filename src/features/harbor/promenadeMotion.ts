// Al rientro (anche dopo un salto nel tempo) nessuna posizione vecchia deve rimanere visibile.
function visible(node: SVGElement, inside: boolean) {
  if (inside === node.hasAttribute("display")) {
    if (inside) node.removeAttribute("display");
    else node.setAttribute("display", "none");
  }
  return inside;
}

/** Il panorama deborda dal viewBox nelle schede larghe. Misuriamo il ritaglio solo al ridimensionamento. */
export function bindPromenade(root: SVGSVGElement, parts: ReadonlyMap<string, SVGElement>) {
  const move = (id: string, value: string) => parts.get("pa-" + id)?.setAttribute("transform", value);
  const birds = parts.get("pa-skybirds")!.querySelectorAll("path");
  const stars = parts.get("pa-ripples")!.querySelectorAll("use");
  const cable = parts.get("pa-lift")!.firstElementChild!;
  let left = -Infinity, right = Infinity;
  let time = 0, w = 0;
  function drawCrossings() {
    const sail = ((time * 58 + 694) % 2784) - 784;
    if (visible(parts.get("pa-sail")!, sail >= left - 80 && sail <= right + 80)) {
      move("sail", `translate(${sail} ${173 + 2 * Math.sin(9 * w)}) rotate(${4 * Math.sin(11 * w)})`);
    }
    birds.forEach((bird, i) => {
      const x = ((time * 28 * (1 + (i % 2)) + i * 431 + 760) % 2688) - 744;
      if (!visible(bird, x >= left - 20 && x <= right + 20)) return;
      const y = 26 + 10 * (i % 3) + 7 * Math.sin(w * 3 + 2 * i);
      const a = -5 - 4.9 * Math.sin(17 * w + i * 0.8);
      bird.setAttribute("transform", `translate(${x} ${y}) scale(${0.49 + (i % 3) * 0.16})`);
      bird.setAttribute("d", `M-15 ${a}Q-7 ${a - 2} 0 0Q7 ${a - 2} 15 ${a}`);
    });
  }
  function draw(seconds: number, angle: number) {
    time = seconds;
    w = angle;
    const lift = 84 + 19 * Math.sin(w);
    move("lift", `translate(803 ${lift})`);
    cable.setAttribute(
      "d",
      `M-5 -12V${31 - lift}L0 ${25 - lift}L5 ${31 - lift}V-12M0 ${25 - lift}V-12`,
    );
    drawCrossings();
    parts.get("pa-beacon")!.setAttribute("opacity", String(0.44 + 0.55 * Math.cos(w * 3) ** 8));
    stars.forEach((star, i) =>
      star.setAttribute(
        "opacity",
        String((0.5 + 0.5 * Math.cos(w * (11 + (i % 6)) + i * 4.7)) ** 4),
      ),
    );
  }
  const clip = root.parentElement;
  const observer = clip && typeof ResizeObserver !== "undefined" ? new ResizeObserver(() => {
    const scene = root.getBoundingClientRect();
    if (!scene.width) return;
    const box = clip.getBoundingClientRect();
    left = (box.left - scene.left) * 1200 / scene.width;
    right = (box.right - scene.left) * 1200 / scene.width;
    drawCrossings();
  }) : undefined;
  if (clip) observer?.observe(clip);
  return { draw, disconnect: () => observer?.disconnect() };
}
