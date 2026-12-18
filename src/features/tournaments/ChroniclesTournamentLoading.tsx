import { useEffect, useRef, useState } from "react";
import { useOutlookTheme } from "../../shared/useOutlookTheme";
import { CelestialArena } from "./celestial/CelestialArena";
import { DURATION_MS } from "./celestial/sequence";
import "../../styles/chronicles-arena.css";

export const CHRONICLES_TOURNAMENT_LOADING_MS = DURATION_MS;

const CHRONICLES_LOADING_PHASES = ["Gironi", "Eliminazione", "Classifica"] as const;

export function ChroniclesTournamentLoading({
  durationMs = CHRONICLES_TOURNAMENT_LOADING_MS,
}: {
  durationMs?: number;
}) {
  const [activePhase, setActivePhase] = useState(0);
  const scene = useRef<HTMLElement>(null);
  const outlook = useOutlookTheme();

  useEffect(() => {
    scene.current?.scrollIntoView?.({ block: "nearest" });
    const phaseDurationMs = durationMs / CHRONICLES_LOADING_PHASES.length;
    const timers = CHRONICLES_LOADING_PHASES.slice(1).map((_, index) =>
      window.setTimeout(
        () => setActivePhase(index + 1),
        phaseDurationMs * (index + 1),
      ),
    );
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, [durationMs]);

  return (
    <section
      ref={scene}
      className="chronicles-tournament-loading"
      aria-labelledby="chronicles-loading-title"
      aria-busy="true"
      role="status"
    >
      <CelestialArena durationMs={durationMs} hidden={outlook} />
      <h2 id="chronicles-loading-title">Chronicles<span className="sr-only"> of Ludosport</span></h2>
      <p className={outlook ? undefined : "sr-only"}>Il torneo è in corso. I sei atleti si affrontano nell’Arena Celeste.</p>
      <ol className="chronicles-loading-progress" aria-label="Fasi del torneo">
        {CHRONICLES_LOADING_PHASES.map((label, index) => {
          const complete = index < activePhase;
          const active = index === activePhase;
          return (
            <li
              key={label}
              className={complete ? "is-complete" : active ? "is-active" : undefined}
              aria-current={active ? "step" : undefined}
              style={{ animationDuration: `${durationMs / CHRONICLES_LOADING_PHASES.length}ms` }}
            >
              <span aria-hidden="true" />
              <b>{label}</b>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
