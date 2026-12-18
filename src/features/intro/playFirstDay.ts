import { cameraAt, INTRO_MS } from "./firstDayCamera";
import { firstDayLight } from "./firstDayLight";
import { CAMERA_DELAY_MS, COVERED_AT } from "./harborWave";
import { loadingWaves } from "./loadingWaves";
import { monitorPlane, room, type Surface } from "./roomLayout";

export function playFirstDay(stage: HTMLElement, camera: HTMLElement, done: () => void) {
  const planes = Array.from(camera.querySelectorAll<HTMLElement>("[data-plane]"), element =>
    ({ element, plane: room[element.dataset.plane as Surface] }));
  const screen = camera.querySelector<HTMLElement>(".pov-monitor")!;
  const cup = camera.querySelector<HTMLElement>(".pov-cup")!;
  const harbour = camera.querySelector<HTMLElement>(".pov-harbour")!;
  const canvas = camera.querySelector<HTMLCanvasElement>(".pov-light")!;
  const waves = loadingWaves(screen.querySelector<HTMLCanvasElement>(".pov-waves")!);
  const light = firstDayLight(canvas);
  stage.style.setProperty("--pov-room-start", `${CAMERA_DELAY_MS}ms`);

  // La dissolvenza delle luci è anche l'orologio della ripresa, inclusi i ritorni da una scheda sospesa.
  const clock = canvas.animate([
    { opacity: 0 }, { opacity: 1, offset: .09 }, { opacity: 1, offset: .94 }, { opacity: 0 },
  ], { duration: INTRO_MS, delay: CAMERA_DELAY_MS, fill: "both" });
  clock.onfinish = done;
  let frame = 0;
  let screenPlane = monitorPlane(stage.clientWidth, stage.clientHeight);

  function resize() {
    const { clientWidth: width, clientHeight: height } = stage;
    if (!width || !height) return;
    canvas.width = width;
    canvas.height = height;
    screenPlane = monitorPlane(width, height);
    screen.style.width = `${screenPlane.width}px`;
    screen.style.height = `${screenPlane.height}px`;
  }

  function tick() {
    const elapsed = Number(clock.currentTime);
    const seconds = Math.max(0, elapsed - CAMERA_DELAY_MS) / 1000;
    // Il cambio di fondale resta dietro la schiuma anche se la scheda era sospesa.
    screen.toggleAttribute("data-covered", elapsed >= COVERED_AT * 1000);
    if (seconds < 10.65) waves(elapsed / 1000, canvas.width, canvas.height);
    const view = cameraAt(seconds, canvas.width, canvas.height);
    for (const { element, plane } of planes) element.style.transform = view.transform(plane);
    cup.style.transform = view.cupTransform();
    screen.style.transform = view.transform(screenPlane);
    harbour.style.transform = `translate(${-16 - 47 * view.x}px, ${-24 + (view.y - 1.42) * 46}px)`;
    if (seconds > 0) light(seconds, view);
    if (seconds * 1000 < INTRO_MS) frame = requestAnimationFrame(tick);
  }

  resize();
  tick();
  window.addEventListener("resize", resize);
  return () => {
    window.removeEventListener("resize", resize);
    cancelAnimationFrame(frame);
    clock.cancel();
    stage.style.removeProperty("--pov-room-start");
    screen.removeAttribute("data-covered");
    screen.style.removeProperty("width");
    screen.style.removeProperty("height");
    screen.style.removeProperty("transform");
  };
}
