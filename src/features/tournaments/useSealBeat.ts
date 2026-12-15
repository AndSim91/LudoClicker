import { useCallback, useEffect, useLayoutEffect, useRef } from "react";
import { beatDuration, GOOD_MS, PERFECT_MS } from "../../game/cthulhuRitual";

/** L'anello e il giudizio condividono lo stesso orologio reale. Il gestionale
 * resta in pausa e non serve ridisegnare i sei a ogni fotogramma. */
export function useSealBeat(index: number, active: boolean, play: (offset: number | null) => void) {
  const ring = useRef<SVGGElement>(null);
  const target = useRef<number | null>(null);
  const strike = useCallback(() => {
    if (target.current === null) return;
    const delta = performance.now() - target.current;
    target.current = null;
    play(delta > GOOD_MS + 120 ? null : delta);
  }, [play]);

  useLayoutEffect(() => {
    if (!active || !ring.current) return;
    const el = ring.current;
    const duration = beatDuration(index);
    target.current = performance.now() + duration;
    let frame: number;
    function tick() {
      if (target.current === null) return;
      const now = performance.now();
      const left = target.current - now;
      if (left < -GOOD_MS - 120) {
        strike();
        return;
      }
      el.setAttribute("transform", `scale(${1 + left / duration})`);
      const zone = Math.abs(left) <= PERFECT_MS ? "perfect" : Math.abs(left) <= GOOD_MS ? "good" : "far";
      if (el.dataset.zone !== zone) el.dataset.zone = zone;
      frame = requestAnimationFrame(tick);
    }
    tick();
    return () => {
      cancelAnimationFrame(frame);
      target.current = null;
    };
  }, [active, index, strike]);

  useEffect(() => {
    if (!active) return;
    const hit = (event: KeyboardEvent) => {
      if (event.target instanceof HTMLButtonElement && event.target.classList.contains("moment-skip")) return;
      if (event.code !== "Space" && event.key !== "Enter") return;
      event.preventDefault();
      if (!event.repeat) strike();
    };
    window.addEventListener("keydown", hit);
    return () => window.removeEventListener("keydown", hit);
  }, [active, strike]);
  return { ring, strike };
}
