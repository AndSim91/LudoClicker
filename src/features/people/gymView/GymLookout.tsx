import { usePhoneBack } from "../../../shared/usePhoneBack";
import { ArrowLeft } from "lucide-react";
import { useLayoutEffect, useRef, type CSSProperties, type MouseEvent, type ReactNode } from "react";
import { motionReduced } from "../../../shared/motion";
import { GenoaHarbor } from "../../harbor/GenoaHarbor";
import { HARBOR } from "../../harbor/harborGeometry";
import type { GymLayout } from "../gymHall";
import { GymCelebration } from "../GymNight";
import { GymGlazing } from "./GymGlazing";
import { gymCamera, type GymViewport } from "./gymCamera";
import { gymWindows, type GymWindow } from "./gymWindows";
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

function transform({ x, y, sx, sy }: { x: number; y: number; sx: number; sy: number }) {
  return `translate(${x} ${y}) scale(${sx} ${sy})`;
}

export function GymHarborZoom({ visit, rockyShore, onExit, onCovered }: {
  visit: Visit;
  rockyShore?: ReactNode;
  onExit: () => void;
  onCovered: (covered: boolean) => void;
}) {
  const { layout, opening, origin, gaze } = visit;
  const back = useRef<HTMLButtonElement>(null);
  const pane = useRef<SVGGElement>(null);
  const city = useRef<SVGGElement>(null);
  const bars = useRef<SVGGElement>(null);
  const leave = useRef<() => void>(() => {});
  usePhoneBack(true, () => leave.current());
  const doubleTap = useDoubleTap();

  useLayoutEffect(() => {
    const target = origin.parentElement!;
    const pan = origin.closest<HTMLElement>(".gym-pan")!;
    const view = pan.parentElement!;
    const camera = gymCamera(layout.threshold, opening, gaze);
    let viewport: GymViewport;
    let progress = 0;
    let returning = false;
    let request = 0;
    let last = performance.now();

    // Le pose, i duelli e le scintille rimangono nel loro albero. Cambia solo la telecamera.
    function draw() {
      if (!viewport) return;
      const frame = camera.frame(progress, viewport);
      view.style.height = `${frame.viewHeight}px`;
      pan.style.transform = frame.room;
      pane.current!.setAttribute("transform", transform(frame.pane));
      pane.current!.style.opacity = String(frame.opacity);
      city.current!.setAttribute("transform", transform(frame.city));
      if (bars.current) {
        bars.current.setAttribute("transform", frame.bars);
        bars.current.style.opacity = String(frame.glass);
      }
    }

    function measure() {
      pan.style.transform = "";
      const { x, y, width, height } = pan.getBoundingClientRect();
      const glass = target.getBoundingClientRect();
      if (width && height && glass.width && glass.height) {
        viewport = { width, height, pane: { x: glass.x - x, y: glass.y - y, w: glass.width, h: glass.height } };
        draw();
      }
    }

    function tick(now: number) {
      const dt = Math.max(0, now - last);
      last = now;
      const step = motionReduced() ? 1 : dt / (returning ? 1850 : camera.ms);
      progress = returning ? Math.max(0, progress - step) : Math.min(1, progress + step);
      draw();
      if (progress === 1 && !returning) onCovered(true);
      if (returning && progress === 0) onExit();
      else if (progress !== 1 || returning) request = requestAnimationFrame(tick);
    }

    leave.current = () => {
      if (returning) return;
      returning = true;
      onCovered(false);
      cancelAnimationFrame(request);
      last = performance.now();
      tick(last);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") leave.current();
    };
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
    observer?.observe(pan);
    observer?.observe(target);
    measure();
    tick(last);
    back.current?.focus({ preventScroll: true });
    document.addEventListener("keydown", escape);
    return () => {
      observer?.disconnect();
      onCovered(false);
      document.removeEventListener("keydown", escape);
      cancelAnimationFrame(request);
      view.style.height = "";
      pan.style.transform = "";
    };
  }, [layout, opening, origin, gaze, onExit, onCovered]);

  return (
    <div className="gym-harbor-zoom" role="region" aria-label="Genova di notte">
      <svg width="100%" height="100%" aria-hidden={!rockyShore} onDoubleClick={() => leave.current()}
        onClick={(event) => { if (doubleTap(event)) leave.current(); }}>
        <g ref={pane}>
          <GymGlazing opening={opening} bars={bars}>
            <g ref={city}>
              <GenoaHarbor width={HARBOR.width} height={HARBOR.height}
                aria-hidden={!rockyShore} rockyShore={rockyShore}>
                {opening.kind === "dome" && <GymCelebration wide />}
              </GenoaHarbor>
            </g>
          </GymGlazing>
        </g>
      </svg>
      <button type="button" className="gym-return" ref={back} onClick={() => leave.current()}>
        <ArrowLeft size={17} aria-hidden="true" /> Torna in palestra
      </button>
    </div>
  );
}
