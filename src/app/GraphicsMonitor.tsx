import { useEffect, useRef } from "react";
import { watchFrameRate } from "./frameRate";

const label = { full: "", light: " · Effetti ridotti", minimal: " · Effetti minimi" };

export function GraphicsMonitor({ adaptive, showFps }: { adaptive: boolean; showFps: boolean }) {
  const counter = useRef<HTMLElement>(null);
  const enabled = adaptive || showFps;

  useEffect(() => {
    if (!enabled || typeof requestAnimationFrame !== "function") return;
    const root = document.documentElement;
    const stop = watchFrameRate(adaptive, (fps, level) => {
      // Solo un cambio di livello deve risvegliare gli osservatori delle scene.
      if ((root.dataset.effects ?? "full") !== level) {
        if (level === "full") delete root.dataset.effects;
        else root.dataset.effects = level;
      }
      if (counter.current) {
        const text = `${fps} FPS${label[level]}`;
        if (counter.current.textContent !== text) counter.current.textContent = text;
      }
    });
    return () => {
      stop();
      delete root.dataset.effects;
    };
  }, [adaptive, enabled]);

  return showFps ? <small className="fps-counter" ref={counter}>… FPS</small> : null;
}
