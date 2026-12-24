import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { GYM_STAGES } from "../../../content/gymStages";
import { createInitialState } from "../../../game/initialState";
import { HARBOR } from "../../harbor/harborGeometry";
import { GymScene } from "../GymScene";
import { getGymLayout } from "../gymHall";
import { gymCamera } from "./gymCamera";
import { glazing, gymWindows } from "./gymWindows";

afterEach(() => {
  vi.restoreAllMocks();
  cleanup();
  document.documentElement.classList.remove("reduce-motion");
});

it.each([1, 500, 10_000])("mostra Vedetta solo nel panorama di agosto con %i iscritti", (activeMembers) => {
  document.documentElement.classList.add("reduce-motion");
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
  const initial = createInitialState(1000);
  const at = (currentMonth: number) => (
    <GymScene state={{ ...initial, school: { ...initial.school, activeMembers, currentMonth } }} />
  );
  const { container, rerender } = render(at(8));
  const vedetta = () => container.querySelectorAll(".genoa-vedetta canvas");
  expect(vedetta()).toHaveLength(0);
  fireEvent.doubleClick(screen.getAllByRole("button", { name: /Guarda Genova/ })[0]);
  const port = container.querySelector(".gym-harbor-zoom .genoa-harbor")!;
  const waves = port.querySelector(".genoa-waves");
  for (const month of [8, 9, 19, 20, 21, 31, 32, 33]) {
    rerender(at(month));
    const august = [8, 20, 32].includes(month);
    expect(container.querySelector(".gym-harbor-zoom .genoa-harbor")).toBe(port);
    expect(vedetta()).toHaveLength(august ? 1 : 0);
    expect(waves?.hasAttribute("mask")).toBe(august);
  }
  rerender(at(44));
  expect(vedetta()).toHaveLength(1);
  fireEvent.click(screen.getByRole("button", { name: "Torna in palestra" }));
  expect(vedetta()).toHaveLength(0);
});

it("accarezza Vedetta anche da tastiera, senza uscire al doppio tocco sul procione", () => {
  document.documentElement.classList.add("reduce-motion");
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
  const state = createInitialState(1000);
  state.school.currentMonth = 8;
  const onPet = vi.fn();
  const { container } = render(<GymScene state={state} onPetVedetta={onPet} />);
  fireEvent.doubleClick(screen.getAllByRole("button", { name: /Guarda Genova/ })[0]);
  const target = screen.getByRole("button", { name: "Accarezza Vedetta" });
  fireEvent.click(target, { detail: 1 });
  const heart = container.querySelector(".vedetta-heart");
  expect(heart).toBeInTheDocument();
  fireEvent.click(target, { detail: 2 });
  fireEvent.doubleClick(target);
  expect(heart).not.toBeInTheDocument();
  expect(container.querySelector(".vedetta-heart")).toBeInTheDocument();
  fireEvent.keyDown(target, { key: "Enter" });
  expect(onPet).toHaveBeenCalledTimes(3);
  fireEvent.doubleClick(container.querySelector(".gym-harbor-zoom .genoa-harbor")!);
  expect(target).not.toBeInTheDocument();
});

it("mantiene gli atleti e consente il rientro con pulsante, doppio clic o Esc", () => {
  document.documentElement.classList.add("reduce-motion");
  const state = createInitialState(1000);
  state.school.activeMembers = 500;
  const { container } = render(<GymScene state={state} />);
  const windows = screen.getAllByRole("button", { name: /Guarda Genova/ });
  expect(windows).toHaveLength(6);
  const pair = container.querySelector(".gym-pair");
  expect(pair).toBeInTheDocument();
  fireEvent.click(windows[0], { detail: 1 });
  expect(screen.queryByText("Torna in palestra")).toBeNull();

  for (const [index, leave] of [
    () => fireEvent.click(screen.getByRole("button", { name: "Torna in palestra" })),
    () => fireEvent.doubleClick(container.querySelector(".gym-harbor-zoom .genoa-harbor")!),
    () => fireEvent.keyDown(document, { key: "Escape" }),
  ].entries()) {
    fireEvent.doubleClick(windows[index]);
    expect(container.querySelector(".gym-harbor-zoom .genoa-ferry")).toBeInTheDocument();
    const grid = container.querySelector(".gym-harbor-trim g[clip-path] g");
    expect(grid).toHaveAttribute("fill", "none");
    expect(container.querySelector(".gym-view")).toHaveAttribute("data-visiting");
    expect(container.querySelector(".gym-art")).toHaveAttribute("data-distant");
    expect(container.querySelector(".gym-pair")).toBe(pair);
    leave();
    expect(windows[index]).toHaveFocus();
    expect(screen.queryByText("Torna in palestra")).toBeNull();
    expect(container.querySelector(".gym-view")).not.toHaveAttribute("data-visiting");
    expect(container.querySelector(".gym-art")).not.toHaveAttribute("data-distant");
    expect(container.querySelector(".gym-pair")).toBe(pair);
  }
});

it.each([393 * 9 / 16, 148])("avvia un solo passaggio al doppio tocco seguito da dblclick (palestra alta %f px)", height => {
  const state = createInitialState(1000);
  state.school.activeMembers = 2100;
  const { container } = render(<section className="phone-gym"><GymScene state={state} compact /></section>);
  const glass = screen.getAllByRole("button", { name: /Guarda Genova/ })[3];
  const pan = container.querySelector<HTMLElement>(".gym-pan")!;
  vi.spyOn(pan, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 48, 393, height));
  vi.spyOn(glass.parentElement!, "getBoundingClientRect").mockReturnValue(new DOMRect(212, 74, 47, 35));
  const tracks: { element: Element; frames: Keyframe[]; animation: Animation }[] = [];
  const previous = Object.getOwnPropertyDescriptor(Element.prototype, "animate");
  Object.defineProperty(Element.prototype, "animate", {
    configurable: true,
    value(this: Element, frames: Keyframe[]) {
      const animation = { currentTime: 320, cancel: vi.fn(), updatePlaybackRate: vi.fn() } as unknown as Animation;
      tracks.push({ element: this, frames, animation });
      return animation;
    },
  });
  try {
    fireEvent.click(glass, { detail: 1 });
    fireEvent.click(glass, { detail: 2 });
    fireEvent.doubleClick(glass, { detail: 2 });
    expect(container.querySelector(".phone-gym")).toHaveAttribute("data-visiting");
    const still = tracks.filter(t => t.element.matches(".gym-harbor-still"));
    expect(still).toHaveLength(1);
    if (height === 393 * 9 / 16) expect(tracks.some(t => t.element === pan.parentElement)).toBe(false);
    expect(tracks.some(t => t.frames.some(f => "height" in f))).toBe(false);
    expect(tracks.some(t => t.element === pan && t.frames.some(f => "transform" in f))).toBe(false);
    const count = tracks.length;
    fireEvent.click(screen.getByRole("button", { name: "Torna in palestra" }));
    expect(tracks).toHaveLength(count);
    for (const { animation } of tracks) expect(animation.updatePlaybackRate).toHaveBeenCalledOnce();
    act(() => { still[0].animation.onfinish!(new Event("finish") as AnimationPlaybackEvent); });
    expect(pan.parentElement!.style.minHeight).toBe("");
    expect(container.querySelector(".phone-gym")).not.toHaveAttribute("data-visiting");
    expect(glass).toHaveFocus();
  } finally {
    if (previous) Object.defineProperty(Element.prototype, "animate", previous);
    else Reflect.deleteProperty(Element.prototype, "animate");
  }
});

it("allarga l'arco senza gonfiarlo e copre tutto il vetro anche sul telefono stretto", () => {
  const layout = getGymLayout(GYM_STAGES.findIndex(stage => stage.threshold === 2_000));
  const width = 320;
  const height = 131;
  const scale = height / layout.frame.h;
  for (const opening of gymWindows(layout)) {
    const camera = gymCamera(layout.threshold, opening, .5);
    const box = {
      x: width / 2 + (opening.x - 320) * scale, y: (opening.y - layout.frame.y) * scale,
      w: opening.w * scale, h: opening.h * scale,
    };
    let lastHeight = box.h;
    for (let i = 0; i <= 60; i++) {
      const { viewHeight, pane, city } = camera.frame(i / 60, { width, height, pane: box });
      const h = pane.sy * glazing(opening).height;
      expect(h).toBeGreaterThanOrEqual(lastHeight - .001);
      lastHeight = h;
      const left = pane.x + city.x * pane.sx;
      const top = pane.y + city.y * pane.sy;
      expect(left).toBeLessThanOrEqual(Math.max(0, pane.x) + .001);
      expect(top).toBeLessThanOrEqual(Math.max(0, pane.y) + .001);
      expect(left + HARBOR.width * city.sx * pane.sx).toBeGreaterThanOrEqual(Math.min(width, pane.x + opening.w * pane.sx) - .001);
      expect(top + HARBOR.height * city.sy * pane.sy).toBeGreaterThanOrEqual(Math.min(viewHeight, pane.y + h) - .001);
    }
  }
});

it("attraversa ciascun vetro dal punto selezionato e termina con Genova intera", () => {
  GYM_STAGES.forEach(({ threshold }, stage) => {
    const layout = getGymLayout(stage);
    const windows = gymWindows(layout);
    expect(windows).toHaveLength(layout.venue === "academy" ? 6 : 1);
    for (const opening of windows) {
      const cam = gymCamera(threshold, opening, .5);
      const pano = { width: 800, height: 200, pane: { ...opening, x: 100, y: 20 } };
      const start = cam.frame(0, pano).pane;
      expect(start.x).toBeCloseTo(100);
      expect(start.y).toBeCloseTo(20);
      for (const t of [.2, .5, .8, 1]) {
        const { pane, city } = cam.frame(t, pano);
        expect(city.sx * pane.sx).toBeCloseTo(city.sy * pane.sy);
      }
      const { viewHeight, pane, city } = cam.frame(1, pano);
      expect(viewHeight).toBe(450);
      expect(pane.x + pane.sx * city.x).toBeCloseTo(0);
      expect(pane.y + pane.sy * city.y).toBeCloseTo(0);
      expect(pane.sx * city.sx * HARBOR.width).toBeCloseTo(pano.width);
      expect(pane.sy * city.sy * HARBOR.height).toBeCloseTo(viewHeight);
    }
  });
});
