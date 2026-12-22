export const levels = ["full", "balanced", "light", "essential", "minimal"] as const;
export type EffectsLevel = (typeof levels)[number];

// I limiti riguardano solo le scene di contorno. Comandi, minigiochi e tornei hanno il proprio tempo.
export const graphics = {
  full:      { sceneFps: 60, backgroundFps: 30, scale: 1,    particles: 1,    courts: 4 },
  balanced:  { sceneFps: 30, backgroundFps: 15, scale: 0.85, particles: 0.5,  courts: 2 },
  light:     { sceneFps: 20, backgroundFps: 0,  scale: 0.7,  particles: 0.15, courts: 1 },
  essential: { sceneFps: 12, backgroundFps: 0,  scale: 0.5,  particles: 0,    courts: 1 },
  minimal:   { sceneFps: 0,  backgroundFps: 0,  scale: 0,    particles: 0,    courts: 0 },
} as const satisfies Record<EffectsLevel, object>;

export function sceneQuality() {
  const name = typeof document !== "undefined" ? document.documentElement.dataset.effects : undefined;
  return graphics[name as EffectsLevel] ?? graphics.full;
}
