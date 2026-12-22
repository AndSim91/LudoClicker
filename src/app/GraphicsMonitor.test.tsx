import { cleanup, render } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { ambientMotionStopped, motionReduced } from "../shared/motion";
import { playScene } from "../features/people/sceneMotion";
import { canSpar } from "../features/people/gymSparring";
import { GraphicsMonitor } from "./GraphicsMonitor";

const root = document.documentElement;

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  root.classList.remove("reduce-motion");
  delete root.dataset.theme;
  delete root.dataset.effects;
});

function frameClock() {
  let time = 0;
  let id = 0;
  const pending = new Map<number, FrameRequestCallback>();
  vi.stubGlobal("requestAnimationFrame", (run: FrameRequestCallback) => {
    pending.set(++id, run);
    return id;
  });
  vi.stubGlobal("cancelAnimationFrame", (key: number) => pending.delete(key));
  function frame(now: number) {
    time = now;
    const callbacks = Array.from(pending.values());
    pending.clear();
    callbacks.forEach(run => run(now));
  }
  function seconds(count: number, fps: number) {
    for (let second = 0; second < count; second++) {
      const start = time;
      for (let i = 1; i <= fps; i++) frame(start + i * 1_000 / fps);
    }
  }
  return { frame, seconds, pending };
}

it("ignora cali isolati e ripristina un livello alla volta solo con fluidità stabile", () => {
  const clock = frameClock();
  const { container } = render(<GraphicsMonitor adaptive showFps />);
  clock.frame(0);
  clock.seconds(2, 20);
  clock.seconds(1, 30);
  clock.seconds(2, 29);
  expect(root.dataset.effects).toBeUndefined();
  clock.seconds(1, 29);
  expect(container).toHaveTextContent("29 FPS · Bilanciata");
  expect(root.dataset.effects).toBe("balanced");
  clock.seconds(3, 25);
  expect(root.dataset.effects).toBe("light");
  clock.seconds(3, 25);
  expect(root.dataset.effects).toBe("essential");
  clock.seconds(3, 25);
  expect(root.dataset.effects).toBe("minimal");
  expect(ambientMotionStopped()).toBe(true);
  expect(motionReduced()).toBe(false);
  clock.seconds(9, 60);
  clock.seconds(1, 44);
  clock.seconds(9, 45);
  expect(root.dataset.effects).toBe("minimal");
  clock.seconds(1, 45);
  expect(root.dataset.effects).toBe("essential");
  clock.seconds(10, 60);
  expect(root.dataset.effects).toBe("light");
  clock.seconds(10, 60);
  expect(root.dataset.effects).toBe("balanced");
  clock.seconds(10, 60);
  expect(root.dataset.effects).toBeUndefined();
  expect(container.textContent).toBe("60 FPS · Completa");
});

it("allunga le attese dopo ricadute consecutive e le azzera dopo una prova riuscita", () => {
  const clock = frameClock();
  render(<GraphicsMonitor adaptive showFps={false} />);
  clock.frame(0);
  for (const wait of [10, 30, 60, 120, 120]) {
    clock.seconds(3, 25);
    clock.seconds(wait - 1, 55);
    expect(root.dataset.effects).toBe("balanced");
    clock.seconds(1, 55);
    expect(root.dataset.effects).toBeUndefined();
  }
  clock.seconds(10, 60);
  clock.seconds(3, 25);
  clock.seconds(10, 55);
  expect(root.dataset.effects).toBeUndefined();
});

it("riconosce gli scatti ripetuti anche con media alta, ignorando un singolo blocco", () => {
  const clock = frameClock();
  const { container } = render(<GraphicsMonitor adaptive showFps />);
  clock.frame(0);
  for (let second = 0; second < 6; second++) {
    const start = second * 1_000;
    if (second >= 3) {
      clock.frame(start + 60);
      clock.frame(start + 120);
    }
    clock.frame(start + 180);
    for (let n = 1; n <= 50; n++) clock.frame(start + 180 + n * 820 / 50);
    if (second < 5) expect(root.dataset.effects).toBeUndefined();
  }
  expect(container).toHaveTextContent("53 FPS · Bilanciata");
});

it("sotto i 18 FPS interviene di due livelli e recupera anche su uno schermo a 30 FPS", () => {
  const clock = frameClock();
  render(<GraphicsMonitor adaptive showFps={false} />);
  clock.frame(0);
  clock.seconds(2, 17);
  expect(root.dataset.effects).toBe("light");
  clock.seconds(2, 12);
  expect(root.dataset.effects).toBe("minimal");
  clock.seconds(29, 30);
  expect(root.dataset.effects).toBe("minimal");
  clock.seconds(1, 30);
  expect(root.dataset.effects).toBe("essential");
});

it("ricorda il livello della singola vista senza trasferire i campioni tra pagine", () => {
  const clock = frameClock();
  const page = (scene: string, adaptive = true) => <GraphicsMonitor adaptive={adaptive} showFps scene={scene} />;
  const { rerender } = render(page("school"));
  clock.frame(0);
  clock.seconds(5, 25);
  expect(root.dataset.effects).toBe("balanced");
  rerender(page("mail"));
  expect(root.dataset.effects).toBeUndefined();
  clock.frame(5_100);
  clock.seconds(10, 60);
  rerender(page("school"));
  expect(root.dataset.effects).toBe("balanced");
  clock.frame(15_200);
  clock.seconds(1, 25);
  expect(root.dataset.effects).toBe("balanced");
  expect(clock.pending.size).toBe(1);
  rerender(page("settings", false));
  rerender(page("school"));
  expect(root.dataset.effects).toBeUndefined();
});

it("conserva il duello principale in modalità essenziale e rispetta la scelta manuale", () => {
  root.dataset.theme = "dark";
  root.dataset.effects = "light";
  expect(canSpar(2)).toBe(true);
  root.dataset.effects = "essential";
  expect(canSpar(0)).toBe(true);
  expect(canSpar(1)).toBe(false);
  expect(canSpar()).toBe(false);
  root.classList.add("reduce-motion");
  expect(canSpar(0)).toBe(false);
  root.classList.remove("reduce-motion");
  root.dataset.effects = "minimal";
  expect(canSpar(0)).toBe(false);
});

it("scarta la finestra in corso quando la scheda viene nascosta e cancella il ciclo allo smontaggio", () => {
  const hidden = vi.spyOn(document, "hidden", "get").mockReturnValue(false);
  const clock = frameClock();
  const { unmount } = render(<GraphicsMonitor adaptive showFps={false} />);
  clock.frame(0);
  clock.seconds(1, 12);
  hidden.mockReturnValue(true);
  document.dispatchEvent(new Event("visibilitychange"));
  expect(clock.pending.size).toBe(0);
  hidden.mockReturnValue(false);
  document.dispatchEvent(new Event("visibilitychange"));
  clock.frame(100_000);
  clock.seconds(1, 12);
  expect(root.dataset.effects).toBeUndefined();
  clock.seconds(1, 12);
  expect(root.dataset.effects).toBe("light");
  unmount();
  document.dispatchEvent(new Event("visibilitychange"));
  expect(clock.pending.size).toBe(0);
  expect(root.dataset.effects).toBeUndefined();
});

it("mantiene il contatore indipendente dalla qualità e rispetta la riduzione manuale", () => {
  const clock = frameClock();
  root.classList.add("reduce-motion");
  const { container, rerender } = render(<GraphicsMonitor adaptive showFps={false} />);
  clock.frame(0);
  clock.seconds(3, 20);
  rerender(<GraphicsMonitor adaptive showFps />);
  clock.seconds(1, 20);
  expect(container.textContent).toBe("20 FPS · Bilanciata");
  rerender(<GraphicsMonitor adaptive={false} showFps />);
  expect(root.dataset.effects).toBeUndefined();
  clock.frame(5_000);
  clock.seconds(6, 15);
  expect(container.textContent).toBe("15 FPS");
  expect(root.dataset.effects).toBeUndefined();
  expect(motionReduced()).toBe(true);
  rerender(<GraphicsMonitor adaptive={false} showFps={false} />);
  expect(clock.pending.size).toBe(0);
});

it("disegna meno fotogrammi per ogni livello senza rallentare la scena", async () => {
  const clock = frameClock();
  const progress = { time: 0 };
  const draw = vi.fn();
  const stop = playScene(true, progress, draw, 7, 15);
  let time = 0;
  for (const [level, count] of [["full", 60], ["balanced", 30], ["light", 20], ["essential", 12]] as const) {
    if (level !== "full") root.dataset.effects = level;
    await Promise.resolve();
    clock.frame(time += 100);
    const start = progress.time;
    draw.mockClear();
    clock.seconds(1, 60);
    time += 1_000;
    expect(draw).toHaveBeenCalledTimes(count);
    expect(progress.time - start).toBeCloseTo(1);
  }
  stop?.();
});

it("limita i disegni di una scena attiva, la ferma e la riprende dallo stesso punto", async () => {
  const clock = frameClock();
  const progress = { time: 0 };
  const draw = vi.fn();
  const stop = playScene(true, progress, draw, 7, 15);
  root.dataset.effects = "light";
  await Promise.resolve();
  clock.frame(100);
  clock.frame(120);
  expect(progress.time).toBe(0);
  clock.frame(150);
  expect(progress.time).toBe(0.05);
  root.dataset.effects = "minimal";
  await Promise.resolve();
  expect(draw).toHaveBeenLastCalledWith(7);
  expect(clock.pending.size).toBe(0);
  delete root.dataset.effects;
  await Promise.resolve();
  expect(draw).toHaveBeenLastCalledWith(0.05);
  expect(clock.pending.size).toBe(1);
  stop?.();
});
