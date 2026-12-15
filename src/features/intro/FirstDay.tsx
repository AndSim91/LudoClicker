import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { ProfileNameDialog } from "../../components/ProfileNameDialog";
import { motionReduced } from "../../shared/motion";
import { playFirstDay } from "./firstDayCamera";
import { RentedRoom } from "./RentedRoom";
import "./firstDay.css";

type Props = {
  needsName: boolean;
  enabled: boolean;
  onSubmit: (name: string) => void;
  children: ReactNode;
};

/** The actual form and tutorial share the screen. Neither gets remounted by the zoom. */
export function FirstDay({ needsName, enabled, onSubmit, children }: Props) {
  const [playing, setPlaying] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const camera = useRef<HTMLDivElement>(null);
  const skip = useRef<HTMLButtonElement>(null);
  const restoreFocus = useRef(false);

  // Warm the textures while the player types, without a time-sensitive preload.
  useEffect(() => {
    if (!needsName || !enabled || motionReduced()) return;
    for (const texture of ["sala", "parquet", "scrivania"]) {
      new Image().src = `/assets/intro/${texture}.webp`;
    }
  }, [needsName, enabled]);

  function start(name: string) {
    if (playing) return;
    setPlaying(enabled && !motionReduced() && typeof camera.current?.animate === "function");
    // Let the usual save flow record the name. The first tutorial pauses the clock.
    onSubmit(name);
  }

  useLayoutEffect(() => {
    if (!playing) {
      if (restoreFocus.current) {
        stage.current?.querySelector<HTMLButtonElement>(".tutorial-continue")?.focus({ preventScroll: true });
        restoreFocus.current = false;
      }
      return;
    }
    restoreFocus.current = true;
    const finish = () => setPlaying(false);
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" || event.key === "F9") finish();
    };
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    skip.current?.focus({ preventScroll: true });
    const stop = playFirstDay(stage.current!, camera.current!, finish);
    window.addEventListener("keydown", onKey);
    reduced.addEventListener("change", finish);
    return () => {
      stop();
      window.removeEventListener("keydown", onKey);
      reduced.removeEventListener("change", finish);
    };
  }, [playing]);

  return (
    <div ref={stage} className={playing ? "first-day is-playing" : "first-day"}>
      <div ref={camera} className="pov-camera" inert={playing} aria-hidden={playing || undefined}>
        {playing && <RentedRoom />}
        <div className="pov-monitor">
          <div className="pov-live">
            {children}
            {(needsName || playing) && <ProfileNameDialog onSubmit={start} />}
          </div>
          {playing && (
            <div className="pov-loading">
              <div className="pov-loader">
                <div className="pov-crest"><img src="/assets/ordine-emblem.webp" alt="" /></div>
                <strong>Caricamento in corso</strong>
                <div className="pov-meter"><span /></div>
              </div>
            </div>
          )}
        </div>
      </div>
      {playing && (
        <div className="pov-controls" role="dialog" aria-modal="true" aria-label="Il primo giorno nella sala in affitto">
          <button type="button" className="pov-skip" ref={skip} onClick={() => setPlaying(false)}>
            Salta
          </button>
        </div>
      )}
    </div>
  );
}
