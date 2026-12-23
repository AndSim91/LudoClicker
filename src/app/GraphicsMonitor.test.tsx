import { cleanup, render } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { ambientMotionStopped, motionReduced } from "../shared/motion";
import { backgroundLayer, particleLayer, playScene, playSectorScene } from "../features/people/sceneMotion";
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
    const start = time;
    for (let i = 1; i <= count * fps; i++) frame(start + i * 1_000 / fps);
  }
  // Due ritardi per mezzo secondo, mantenendo la media indicata.
  function withDelays(count: number, fps: number, delay: number) {
    const rest = fps / 2 - 2;
    for (let i = 0; i < count * 2; i++) {
      const start = time;
      frame(start + delay);
      frame(start + 2 * delay);
      for (let j = 1; j <= rest; j++) frame(start + 2 * delay + j * (500 - 2 * delay) / rest);
    }
  }
  return { frame, seconds, withDelays, pending };
}

it("scende rapidamente sotto carico e recupera un livello per volta a 60 FPS", () => {
  const clock = frameClock();
  const { container } = render(<GraphicsMonitor adaptive showFps />);
  clock.frame(0);
  clock.seconds(0.5, 24);
  clock.seconds(1, 60);
  expect(root.dataset.effects).toBeUndefined();
  clock.seconds(1, 24);
  expect(container).toHaveTextContent("24 FPS · Bilanciata");
  clock.seconds(1, 24);
  expect(root.dataset.effects).toBe("light");
  clock.seconds(0.5, 16);
  expect(root.dataset.effects).toBe("minimal");
  expect(ambientMotionStopped()).toBe(true);
  expect(motionReduced()).toBe(false);
  for (const level of ["essential", "light", "balanced", undefined]) {
    clock.seconds(1, 60);
    expect(root.dataset.effects).toBe(level);
  }
  expect(container.textContent).toBe("60 FPS · Completa");
});

it("accetta 30 FPS regolari e recupera qualità senza aspettare dieci secondi", () => {
  const clock = frameClock();
  render(<GraphicsMonitor adaptive showFps={false} />);
  clock.frame(0);
  clock.seconds(6, 30);
  expect(root.dataset.effects).toBeUndefined();
  clock.seconds(1, 24);
  expect(root.dataset.effects).toBe("balanced");
  clock.seconds(1.5, 30);
  expect(root.dataset.effects).toBeUndefined();
});

it.each([30, 42, 54])("ripristina i dettagli se alleggerire non migliora i %i FPS", fps => {
  const clock = frameClock();
  render(<GraphicsMonitor adaptive showFps={false} />);
  clock.frame(0);
  clock.seconds(1, 60);
  clock.seconds(fps >= 50 ? 1.5 : 1, fps);
  expect(root.dataset.effects).toBe("balanced");
  clock.seconds(1, fps);
  for (let i = 0; i < 16; i++) {
    expect(root.dataset.effects).toBeUndefined();
    clock.seconds(0.5, fps);
  }
  clock.seconds(0.5, 12);
  expect(root.dataset.effects).toBe("light");
});

it("evita di oscillare se il tentativo di risalita causa subito un nuovo calo", () => {
  const clock = frameClock();
  render(<GraphicsMonitor adaptive showFps={false} />);
  clock.frame(0);
  clock.seconds(1, 24);
  clock.seconds(1, 60);
  expect(root.dataset.effects).toBeUndefined();
  clock.seconds(1, 24);
  clock.seconds(3, 60);
  expect(root.dataset.effects).toBe("balanced");
  clock.seconds(1, 60);
  expect(root.dataset.effects).toBeUndefined();
  // Al secondo insuccesso aspetta otto secondi. Poi, se la risalita regge,
  // il successivo rallentamento è di nuovo un caso isolato.
  clock.seconds(1, 24);
  clock.seconds(7, 60);
  expect(root.dataset.effects).toBe("balanced");
  clock.seconds(4, 60);
  expect(root.dataset.effects).toBeUndefined();
  clock.seconds(1, 24);
  clock.seconds(1, 60);
  expect(root.dataset.effects).toBeUndefined();
});

it("ignora un singolo blocco e riconosce scatti regolari anche se la media supera 60 FPS", () => {
  const clock = frameClock();
  render(<GraphicsMonitor adaptive showFps={false} />);
  clock.frame(0);
  clock.frame(400);
  clock.seconds(2, 60);
  expect(root.dataset.effects).toBeUndefined();
  clock.withDelays(1, 90, 35);
  expect(root.dataset.effects).toBe("balanced");
  clock.withDelays(1, 120, 35);
  expect(root.dataset.effects).toBeUndefined();
});

it.each([58, 60, 88, 90, 120])("mantiene e recupera tutti i dettagli a %i FPS con piccoli ritardi", fps => {
  const clock = frameClock();
  const { container } = render(<GraphicsMonitor adaptive showFps />);
  clock.frame(0);
  for (let i = 0; i < 10; i++) {
    clock.withDelays(0.5, fps, 25);
    expect(container.textContent).toBe(`${fps} FPS · Completa`);
  }
  clock.seconds(1, 16);
  expect(root.dataset.effects).toBe("minimal");
  clock.withDelays(4, fps, 25);
  expect(root.dataset.effects).toBeUndefined();
});

it("riserva Minima ai cali sotto i 29 FPS sostenuti", () => {
  const clock = frameClock();
  render(<GraphicsMonitor adaptive showFps={false} />);
  clock.frame(0);
  for (const fps of [32, 38, 44]) clock.seconds(1, fps);
  expect(root.dataset.effects).toBe("essential");
  clock.seconds(2, 50);
  expect(root.dataset.effects).toBe("essential");
  clock.seconds(1, 24);
  expect(root.dataset.effects).toBe("minimal");
  clock.withDelays(3, 88, 35);
  expect(root.dataset.effects).toBe("balanced");
});

it.each([48, 88])("annulla il taglio se gli scatti persistono a %i FPS e smette di ripeterlo", fps => {
  const clock = frameClock();
  render(<GraphicsMonitor adaptive showFps={false} />);
  clock.frame(0);
  clock.withDelays(1, fps, 35);
  expect(root.dataset.effects).toBe("balanced");
  clock.withDelays(1, fps, 35);
  for (let i = 0; i < 16; i++) {
    expect(root.dataset.effects).toBeUndefined();
    clock.withDelays(0.5, fps, 35);
  }
  clock.seconds(1, 16);
  expect(root.dataset.effects).toBe("minimal");
});

it("conserva i tagli utili per arrivare a 60 FPS, poi riprova il livello superiore", () => {
  const clock = frameClock();
  render(<GraphicsMonitor adaptive showFps={false} />);
  clock.frame(0);
  clock.seconds(1, 36);
  expect(root.dataset.effects).toBe("balanced");
  clock.seconds(1, 46);
  expect(root.dataset.effects).toBe("light");
  clock.seconds(1, 60);
  expect(root.dataset.effects).toBe("balanced");
  clock.seconds(1, 46);
  expect(root.dataset.effects).toBe("light");
  clock.seconds(3, 60);
  expect(root.dataset.effects).toBe("light");
  clock.seconds(2, 60);
  expect(root.dataset.effects).toBeUndefined();
});

it("ripristina solo l'ultimo livello se il secondo taglio peggiora la fluidità", () => {
  const clock = frameClock();
  render(<GraphicsMonitor adaptive showFps={false} />);
  clock.frame(0);
  clock.seconds(1, 36);
  clock.seconds(1, 46);
  expect(root.dataset.effects).toBe("light");
  clock.seconds(1, 40);
  expect(root.dataset.effects).toBe("balanced");
});

it("riconosce una cadenza irregolare a 30 FPS e può uscire dal minimo anche sotto i 60", () => {
  const clock = frameClock();
  render(<GraphicsMonitor adaptive showFps={false} />);
  clock.frame(0);
  clock.seconds(1, 60);
  for (let i = 0; i < 16; i++) {
    clock.frame(1000 + (i * 2 + 0.75) * 1000 / 30);
    clock.frame(1000 + (i * 2 + 2) * 1000 / 30);
  }
  expect(root.dataset.effects).toBe("balanced");
  clock.seconds(1, 16);
  expect(root.dataset.effects).toBe("minimal");
  clock.seconds(1.5, 30);
  expect(root.dataset.effects).toBe("essential");
});

it("mostra anche un solo aggiornamento al secondo senza scalare alla cieca", () => {
  const clock = frameClock();
  const { container } = render(<GraphicsMonitor adaptive showFps />);
  clock.frame(0);
  clock.seconds(1, 60);
  clock.seconds(6, 1);
  expect(container).toHaveTextContent("1 FPS · Completa");
  clock.seconds(0.5, 12);
  expect(root.dataset.effects).toBe("light");
  clock.seconds(4, 1);
  expect(container).toHaveTextContent("1 FPS · Ridotta");
  clock.seconds(1, 60);
  expect(container).toHaveTextContent("60 FPS · Bilanciata");
});

it("ricorda il livello della singola vista senza trasferire i campioni tra pagine", () => {
  const clock = frameClock();
  const page = (scene: string, adaptive = true) => <GraphicsMonitor adaptive={adaptive} showFps scene={scene} />;
  const { rerender } = render(page("school"));
  clock.frame(0);
  clock.seconds(1.5, 24);
  expect(root.dataset.effects).toBe("balanced");
  rerender(page("mail"));
  expect(root.dataset.effects).toBeUndefined();
  clock.frame(5_100);
  clock.seconds(10, 60);
  rerender(page("school"));
  expect(root.dataset.effects).toBe("balanced");
  clock.frame(15_200);
  clock.seconds(0.5, 24);
  expect(root.dataset.effects).toBe("balanced");
  expect(clock.pending.size).toBe(1);
  rerender(page("settings", false));
  rerender(page("school"));
  expect(root.dataset.effects).toBeUndefined();
});

it("conserva il duello principale in modalità essenziale e rispetta la scelta manuale", () => {
  root.dataset.theme = "dark";
  expect(canSpar(3)).toBe(true);
  root.dataset.effects = "balanced";
  expect(canSpar(1)).toBe(true);
  expect(canSpar(2)).toBe(false);
  root.dataset.effects = "light";
  expect(canSpar(0)).toBe(true);
  expect(canSpar(1)).toBe(false);
  expect(canSpar()).toBe(false);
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
  clock.seconds(0.5, 24);
  hidden.mockReturnValue(true);
  document.dispatchEvent(new Event("visibilitychange"));
  expect(clock.pending.size).toBe(0);
  hidden.mockReturnValue(false);
  document.dispatchEvent(new Event("visibilitychange"));
  clock.frame(100_000);
  clock.seconds(0.5, 24);
  expect(root.dataset.effects).toBeUndefined();
  clock.seconds(0.5, 24);
  expect(root.dataset.effects).toBe("balanced");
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
  clock.seconds(1, 20);
  rerender(<GraphicsMonitor adaptive showFps />);
  clock.seconds(0.5, 20);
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

it("limita solo le miniature a 30 disegni al secondo e conserva il tempo della scena", async () => {
  const clock = frameClock();
  const card = document.createElement("article");
  card.className = "collaborator-sector-card";
  const scene = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  const detail = scene.cloneNode() as SVGSVGElement;
  card.append(scene);
  const progress = { time: 0 };
  const draw = vi.fn();
  const drawDetail = vi.fn();
  const stop = playSectorScene(scene, true, progress, draw, 7);
  const stopDetail = playSectorScene(detail, true, { time: 0 }, drawDetail, 7);
  clock.frame(0);
  draw.mockClear();
  drawDetail.mockClear();
  clock.seconds(1, 120);
  expect(draw).toHaveBeenCalledTimes(30);
  expect(drawDetail).toHaveBeenCalledTimes(60);
  expect(progress.time).toBeCloseTo(1);
  root.dataset.effects = "light";
  await Promise.resolve();
  draw.mockClear();
  clock.seconds(1, 120);
  expect(draw).toHaveBeenCalledTimes(20);
  stop?.();
  stopDetail?.();
  expect(clock.pending.size).toBe(0);
});

it("alterna le coppie di miniature anche dopo un salto senza dimezzare la cadenza", () => {
  const clock = frameClock();
  const calls: string[] = [];
  const stops = ["writing", "events", "equipment", "gadget"].map(role => {
    const card = document.createElement("article");
    card.className = "collaborator-sector-card";
    card.dataset.sector = role;
    const scene = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    card.append(scene);
    return playSectorScene(scene, true, { time: 0 }, () => calls.push(role), 0);
  });
  for (const start of [0, 1_200]) {
    clock.frame(start);
    for (let frame = 1; frame <= 60; frame++) {
      calls.length = 0;
      clock.frame(start + frame * 1_000 / 60);
      expect(calls).toEqual(frame % 2 ? ["events", "equipment"] : ["writing", "gadget"]);
    }
  }
  stops.forEach(stop => stop?.());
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
  expect(draw).toHaveBeenLastCalledWith(0.05);
  expect(clock.pending.size).toBe(0);
  delete root.dataset.effects;
  await Promise.resolve();
  expect(draw).toHaveBeenLastCalledWith(0.05);
  expect(clock.pending.size).toBe(1);
  root.classList.add("reduce-motion");
  await Promise.resolve();
  expect(draw).toHaveBeenLastCalledWith(7);
  expect(clock.pending.size).toBe(0);
  stop?.();
});

it("conserva la fase del fondale mentre cambia qualità", () => {
  const draw = vi.fn();
  const scenery = backgroundLayer(draw);
  let now = 0;
  scenery(0);
  for (const [level, count] of [["full", 30], ["balanced", 15], ["light", 0], ["essential", 0], ["balanced", 15]] as const) {
    if (level !== "full") root.dataset.effects = level;
    draw.mockClear();
    for (let i = 1; i <= 60; i++) scenery(now + i / 60);
    expect(draw).toHaveBeenCalledTimes(count);
    now++;
  }
  expect(draw.mock.lastCall?.[0]).toBeCloseTo(3);
});

it("riduce anche il lavoro per le particelle anziché limitarsi a nasconderle", () => {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.innerHTML = "<circle/>".repeat(20);
  const paint = particleLayer(svg.querySelectorAll("circle"));
  for (const [level, count] of [["balanced", 10], ["light", 3], ["essential", 0], ["full", 20]] as const) {
    root.dataset.effects = level;
    const draw = vi.fn();
    paint(draw);
    expect(draw).toHaveBeenCalledTimes(count);
    expect([...svg.children].filter(n => !(n as SVGElement).style.display)).toHaveLength(count);
  }
});
