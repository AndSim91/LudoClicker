import { memo, useLayoutEffect, useRef } from "react";
import { watchFrameRate } from "./frameRate";
import type { EffectsLevel } from "../shared/graphicsQuality";
import { createGraphicsProfile } from "./graphicsProfile";

const label: Record<EffectsLevel, string> = {
  full: "Completa",
  balanced: "Bilanciata",
  light: "Ridotta",
  essential: "Essenziale",
  minimal: "Minima",
};

function applyLevel(level: EffectsLevel) {
  const root = document.documentElement;
  if ((root.dataset.effects ?? "full") === level) return;
  if (level === "full") delete root.dataset.effects;
  else root.dataset.effects = level;
}

interface MonitorProps {
  adaptive: boolean;
  showFps: boolean;
  scene?: string;
}

export const GraphicsMonitor = memo(function GraphicsMonitor({ adaptive, showFps, scene = "game" }: MonitorProps) {
  const counter = useRef<HTMLElement>(null);
  const profiles = useRef(new Map<string, ReturnType<typeof createGraphicsProfile>>());
  const enabled = adaptive || showFps;

  useLayoutEffect(() => () => applyLevel("full"), []);

  useLayoutEffect(() => {
    const memory = profiles.current;
    if (!adaptive) memory.clear();
    const profile = adaptive ? memory.get(scene) ?? createGraphicsProfile() : undefined;
    if (profile) memory.set(scene, profile);
    applyLevel(profile?.level ?? "full");
    if (!enabled || typeof requestAnimationFrame !== "function") return;
    return watchFrameRate(sample => {
      profile?.observe(sample);
      const level = profile?.level ?? "full";
      applyLevel(level);
      if (counter.current) {
        const text = adaptive ? `${sample.fps} FPS · ${label[level]}` : `${sample.fps} FPS`;
        if (counter.current.textContent !== text) counter.current.textContent = text;
      }
    }, profile?.resetSamples);
  }, [adaptive, enabled, scene]);

  return showFps ? <small key={`${scene}-${adaptive}`} className="fps-counter" ref={counter}>… FPS</small> : null;
});
