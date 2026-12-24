import { usePhoneBack } from "../../../shared/usePhoneBack";
import { ArrowLeft } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, type CSSProperties, type MouseEvent, type ReactNode } from "react";
import { GenoaHarbor } from "../../harbor/GenoaHarbor";
import { HARBOR } from "../../harbor/harborGeometry";
import type { GymLayout } from "../gymHall";
import { GymCelebration } from "../GymNight";
import { GymGlazing } from "./GymGlazing";
import { playGymLookout } from "./playGymLookout";
import { glazing, gymWindows, type GymWindow } from "./gymWindows";
import "./lookout.css";

export interface Visit {
  layout: GymLayout;
  opening: GymWindow;
  origin: HTMLButtonElement;
  gaze: number;
}

// Su touch due tocchi non sempre producono dblclick. Lo scorrimento cancella il click nativo.
function useDoubleTap() {
  const last = useRef<{ target: Element; time: number; x: number; y: number } | null>(null);
  return (event: MouseEvent) => {
    const { currentTarget: target, timeStamp: time, clientX: x, clientY: y } = event;
    const prev = last.current;
    const double = prev?.target === target && time - prev.time < 380 && Math.hypot(x - prev.x, y - prev.y) < 30;
    last.current = double ? null : { target, time, x, y };
    return double || event.detail === 0;
  };
}

export function GymWindows({ layout, visit }: { layout: GymLayout; visit: (target: Visit) => void }) {
  const doubleTap = useDoubleTap();
  return gymWindows(layout).map((opening, index) => {
    const { x, y, w, h, kind, label } = opening;
    const enter = (event: MouseEvent<HTMLButtonElement>) => {
      const origin = event.currentTarget;
      const rect = origin.getBoundingClientRect();
      const gaze = rect.width && event.detail ? (event.clientX - rect.left) / rect.width : .5;
      visit({ layout, opening, origin, gaze });
    };
    return (
      <div key={label} className="gym-layer gym-lookout" style={{
        "--x": x, "--y": y, "--w": w, "--h": h, "--glint-delay": `${-index}s`,
      } as CSSProperties}>
        <button type="button" className={`gym-window is-${kind}`} aria-label={`${label} · Guarda Genova`}
          title="Doppio clic per guardare Genova" onDoubleClick={enter}
          onClick={(event) => { if (doubleTap(event)) enter(event); }} />
      </div>
    );
  });
}

export function GymHarborZoom({ visit, rockyShore, onExit, onCovered }: {
  visit: Visit;
  rockyShore?: ReactNode;
  onExit: () => void;
  onCovered: (covered: boolean) => void;
}) {
  const { opening } = visit;
  const { path, height } = glazing(opening);
  const back = useRef<HTMLButtonElement>(null);
  const zoom = useRef<HTMLDivElement>(null);
  const leave = useRef<() => void>(() => {});
  usePhoneBack(true, () => leave.current());
  const doubleTap = useDoubleTap();

  // Ripristina il focus dopo che React ha tolto inert alla palestra.
  useEffect(() => () => visit.origin.focus({ preventScroll: true }), [visit]);

  useLayoutEffect(() => {
    const playback = playGymLookout(visit, zoom.current!, onCovered, onExit);
    leave.current = playback.leave;
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") leave.current();
    };
    back.current?.focus({ preventScroll: true });
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("keydown", escape);
      playback.dispose();
    };
  }, [visit, onExit, onCovered]);

  return (
    <div className="gym-harbor-zoom" ref={zoom} role="region" aria-label="Genova di notte"
      onDoubleClick={() => leave.current()}
      onClick={(event) => { if (doubleTap(event)) leave.current(); }}>
      <div className="gym-harbor-still" aria-hidden="true" data-window={opening.kind}
        style={{ backgroundImage: `url("${HARBOR.panorama}")` }} />
      <div className="gym-harbor-pane" style={{ width: opening.w, height }}>
        <div className="gym-harbor-cut" style={{ clipPath: `path("${path}")` }}>
          <div className="gym-harbor-city">
            <GenoaHarbor aria-hidden={!rockyShore} rockyShore={rockyShore}>
              {opening.kind === "dome" && <GymCelebration wide />}
            </GenoaHarbor>
          </div>
        </div>
        <svg className="gym-harbor-trim" width={opening.w} height={height} aria-hidden="true">
          <GymGlazing opening={opening} />
        </svg>
      </div>
      <button type="button" className="gym-return" ref={back} onClick={() => leave.current()}>
        <ArrowLeft size={17} aria-hidden="true" /> Torna in palestra
      </button>
    </div>
  );
}
