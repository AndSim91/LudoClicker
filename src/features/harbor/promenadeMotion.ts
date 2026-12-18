/** Il porto segue il tempo della scena, senza aprire un secondo ciclo di animazione. */
export function bindPromenade(parts: ReadonlyMap<string, SVGElement>) {
  const move = (id: string, value: string) => parts.get("pa-" + id)?.setAttribute("transform", value);
  const birds = parts.get("pa-skybirds")!.querySelectorAll("path");
  const stars = parts.get("pa-ripples")!.querySelectorAll("use");
  const cable = parts.get("pa-lift")!.firstElementChild!;
  return (time: number, w: number) => {
    const lift = 84 + 19 * Math.sin(w);
    move("lift", `translate(803 ${lift})`);
    cable.setAttribute(
      "d",
      `M-5 -12V${31 - lift}L0 ${25 - lift}L5 ${31 - lift}V-12M0 ${25 - lift}V-12`,
    );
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
  };
}
