import { motionReduced, watchSceneMotion } from "../../../shared/motion";
import { HARBOR } from "../../harbor/harborGeometry";
import { gymCamera, type GymViewport } from "./gymCamera";
import type { Visit } from "./GymLookout";
import { phoneLookout, phoneTravel } from "./phoneLookout";

function transform({ x, y, sx, sy }: { x: number; y: number; sx: number; sy: number }, factor = 1) {
  return `translate(${x}px, ${y}px) scale(${sx * factor}, ${sy * factor})`;
}

// Il browser interpola le stesse pose su tutti i livelli anche quando la partita
// occupa il thread principale. Il panorama conserva sempre le sue dimensioni 16:9.
function travelFrames(camera: ReturnType<typeof gymCamera>, viewport: GymViewport) {
  const ratio = HARBOR.width / viewport.width;
  const samples = Array.from({ length: 61 }, (_, i) => camera.frame(i / 60, viewport));
  return {
    view: samples.map(f => ({ height: `${f.viewHeight}px` })),
    room: samples.map(f => ({ transform: f.room, opacity: f.roomOpacity })),
    pane: samples.map(f => ({ transform: transform(f.pane), opacity: f.opacity })),
    city: samples.map(f => ({ transform: transform(f.city, ratio) })),
    trim: samples.map(f => ({ opacity: f.glass })),
  };
}

export function playGymLookout(
  { layout, opening, origin, gaze }: Visit, zoom: HTMLElement,
  onCovered: (covered: boolean) => void, onExit: () => void,
) {
  const pan = origin.closest<HTMLElement>(".gym-pan")!;
  const phone = pan.closest<HTMLElement>(".phone-gym");
  const view = pan.parentElement!;
  const target = origin.parentElement!;
  const pane = zoom.querySelector<HTMLElement>(".gym-harbor-pane")!;
  const city = zoom.querySelector<HTMLElement>(".gym-harbor-city")!;
  const trim = zoom.querySelector<SVGSVGElement>(".gym-harbor-trim")!;
  const camera = gymCamera(layout.threshold, opening, gaze);
  const duration = phone ? phoneTravel.enter : camera.ms;
  const returnRate = -duration / (phone ? phoneTravel.leave : 1850);
  let animations: Animation[] = [];
  let returning = false;
  let size: DOMRect;

  function stop() {
    for (const anim of animations) {
      anim.onfinish = null;
      anim.cancel();
    }
    animations = [];
    if (phone) view.style.minHeight = "";
    zoom.removeAttribute("data-moving");
  }

  function finish() {
    // In uscita conserva il primo fotogramma finché React non smonta la visita.
    if (returning) return onExit();
    stop();
    onCovered(true);
  }

  function travel(time: number) {
    // Misura il vetro senza trasformazioni, anche dopo uno scorrimento o una rotazione.
    stop();
    if (motionReduced() || !pan.animate) return finish();
    size = pan.getBoundingClientRect();
    const { x, y, width, height } = size;
    const glass = target.getBoundingClientRect();
    if (!width || !height || !glass.width || !glass.height) return finish();
    const viewport = {
      width, height, pane: { x: glass.x - x, y: glass.y - y, w: glass.width, h: glass.height },
    };
    if (phone) {
      animations = phoneLookout(phone, pan, zoom, viewport);
    } else {
      const frames = travelFrames(camera, viewport);
      zoom.dataset.moving = "window";
      const timing = { duration, fill: "both" } as const;
      animations = [
        view.animate(frames.view, timing),
        pan.animate(frames.room, timing),
        pane.animate(frames.pane, timing),
        city.animate(frames.city, timing),
        trim.animate(frames.trim, timing),
      ];
    }
    for (const anim of animations) {
      if (time) anim.currentTime = time;
      if (returning) anim.playbackRate = returnRate;
    }
    animations[0].onfinish = finish;
  }

  function leave() {
    if (returning) return;
    returning = true;
    onCovered(false);
    if (!animations.length) return travel(duration);
    if (motionReduced() || !animations[0].currentTime) return finish();
    for (const anim of animations) anim.updatePlaybackRate(returnRate);
  }

  // La scala delle finestre è la stessa del palco. L'altezza animata della vista
  // esterna e la prima notifica dell'osservatore non richiedono una nuova ripresa.
  const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(([{ contentRect }]) => {
    if (animations.length && (contentRect.width !== size.width || contentRect.height !== size.height)) {
      travel(Number(animations[0].currentTime));
    }
  });
  observer?.observe(pan);
  const unwatch = watchSceneMotion(() => {
    if (animations.length && motionReduced()) finish();
  });
  phone?.setAttribute("data-visiting", "");
  travel(0);
  return {
    leave,
    dispose() {
      observer?.disconnect();
      unwatch();
      phone?.removeAttribute("data-visiting");
      stop();
      onCovered(false);
    },
  };
}
