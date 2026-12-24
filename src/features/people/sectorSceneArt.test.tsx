import { act, cleanup, render } from "@testing-library/react";
import { createRef } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { GameTimeContext } from "../../game/GameTimeContext";
import type { UpgradeLevels } from "../../game/types";
import { SectorScene } from "./SectorScene";
import { DemoBout, type ShowFrame } from "./DemoBout";
import { Visitor } from "./events/Promenade";
import { bindVisitor, PORT_CYCLE, visits } from "./events/visitorMotion";

const scene = (upgrades: Partial<UpgradeLevels>, idle = true) => (
  <SectorScene role="events" idle={idle} upgrades={upgrades} />
);

afterEach(() => {
  cleanup();
  document.documentElement.classList.remove("reduce-motion");
  vi.unstubAllGlobals();
});

it.each(["writing", "events"] as const)("sospende e riattiva la scena %s con la partita", role => {
  const request = vi.fn(() => 1);
  const cancel = vi.fn();
  vi.stubGlobal("requestAnimationFrame", request);
  vi.stubGlobal("cancelAnimationFrame", cancel);
  const view = (isPaused: boolean) => (
    <GameTimeContext.Provider value={{ isPaused, speed: 1, updateIntervalMs: 200, getNow: Date.now, getWallNow: Date.now }}>
      <SectorScene role={role} idle={false} />
    </GameTimeContext.Provider>
  );
  const { container, rerender } = render(view(false));
  expect(request).toHaveBeenCalledTimes(1);
  rerender(view(true));
  expect(container.querySelector(".sector-scene")).toHaveClass("is-paused");
  expect(cancel).toHaveBeenCalledWith(1);
  expect(request).toHaveBeenCalledTimes(1);
  rerender(view(false));
  expect(request).toHaveBeenCalledTimes(2);
});

describe("Eventi al Porto Antico", () => {
  it("i passanti cambiano direzione senza schiacciarsi o scomparire", () => {
    const { container } = render(<svg>{visits.map((_, i) => <Visitor key={i} index={i} />)}</svg>);
    container.querySelectorAll<SVGGElement>("[data-visitor]").forEach((visitor, i) => {
      const { from, stop, delay, walk, stay } = visits[i];
      const draw = bindVisitor(visitor);
      const body = visitor.querySelector(".body")!;
      const directions = new Set<number>();
      for (let ms = -300; ms <= 100; ms += 10) {
        draw((delay + walk + stay + ms / 1000 + PORT_CYCLE) % PORT_CYCLE);
        expect(visitor).not.toHaveAttribute("display", "none");
        directions.add(Number(body.getAttribute("transform")?.match(/scale\((\S+)/)?.[1]));
      }
      const approach = Math.sign(stop - from);
      expect([...directions]).toEqual([approach, -approach]);
    });
  });

  it("in guardia passi e impugnature restano fermi al cambio di attaccante", () => {
    const show = createRef<ShowFrame>();
    const { container } = render(<svg><DemoBout ref={show} live /></svg>);
    const pose = (time: number) => {
      act(() => show.current!(time));
      return [...container.querySelectorAll<SVGGElement>(".gym-step")].map(step => [
        step.style.transform,
        step.querySelector(".gym-fighter")!.getAttribute("data-form"),
        step.querySelector(".sport-light")!.getAttribute("transform"),
      ]);
    };
    const guard = pose(0);
    expect(guard).toHaveLength(2);
    for (const t of [1, 2.5]) {
      expect(pose(t)).not.toEqual(guard);
      expect(container.querySelector(".gym-clash")).toBeTruthy();
      expect(pose(t + .49)).toEqual(guard);
      expect(pose(t + .51)).toEqual(guard);
    }
  });

  it("srotola il telo nero al livello 1 e il manifesto al 3, indipendentemente dallo stand", () => {
    const { container, rerender } = render(scene({ "recognizable-stand": 5 }));
    expect(container.querySelector("#pa-black")).toBeNull();
    expect(container.querySelector("#events-rollup-clip")).toBeNull();
    for (const level of [1, 2, 3]) {
      rerender(scene({ "wave-rollup": level }));
      expect(container.querySelector('#pa-black rect[fill="#0b0d10"]')).toBeTruthy();
      expect(!!container.querySelector("#events-rollup-clip")).toBe(level >= 3);
      expect(container.querySelector("#pa-lettering")).toBeNull();
    }
  });

  it("allestisce il gazebo nei cinque livelli senza anticipare gli altri acquisti", () => {
    const parts = [
      ["lettering"],
      ["canopy", "fin-left", "station"],
      ["sidewalls"],
      ["wings"],
      ["fin-right", "banner-back", "glow"],
    ];
    const { container, rerender } = render(scene({}));
    for (let level = 0; level <= 5; level++) {
      rerender(scene({ "recognizable-stand": level }));
      parts.forEach((ids, i) =>
        ids.forEach((id) => expect(!!container.querySelector("#pa-" + id)).toBe(level > i)),
      );
      expect(container.querySelector("#pa-arena, #pa-display, #pa-qr, #pa-booth")).toBeNull();
    }
  });

  it("lega pubblico, scansione, arena, spade e gadget ai singoli acquisti, anche senza gazebo personalizzato", () => {
    const items = {
      "prepared-presentation": '[data-visitor="1"]',
      "qr-cards": "#pa-qr",
      "coordinated-demo": "#pa-arena",
      "demo-set": "#pa-display",
      "gadget-event-stall": "#pa-booth",
    };
    const { container, rerender } = render(scene({}));
    const cast = container.querySelector("#pa-host");
    expect(cast).toBeTruthy();
    for (const key of Object.keys(items)) {
      rerender(scene({ [key]: 1 }));
      for (const [other, selector] of Object.entries(items)) {
        expect(!!container.querySelector(selector)).toBe(other === key);
      }
      expect(!!container.querySelector('[data-visitor="2"] .phone')).toBe(key === "qr-cards");
      expect(container.querySelectorAll("#pa-display .sport-light")).toHaveLength(
        key === "demo-set" ? 3 : 0,
      );
      expect(container.querySelector("#pa-host")).toBe(cast);
      expect(container.querySelectorAll("#pa-duel .gym-fighter")).toHaveLength(2);
    }
  });

  it("sul telefono osserva lo scorrimento del pannello aperto", () => {
    let root: IntersectionObserverInit["root"];
    vi.stubGlobal("IntersectionObserver", class {
      constructor(_callback: IntersectionObserverCallback, options: IntersectionObserverInit) {
        root = options.root;
      }
      observe() {}
      disconnect() {}
    });
    const { container } = render(
      <div className="people-view">
        <div className="sector-panel-content">{scene({})}</div>
      </div>,
    );
    expect(root).toBe(container.querySelector(".sector-panel-content"));
  });

  it("ripristina il panorama quando la scheda si allarga anche a orologio fermo", () => {
    let resize: () => void;
    const disconnect = vi.fn();
    vi.stubGlobal("ResizeObserver", class {
      constructor(update: () => void) { resize = update; }
      observe() {}
      disconnect = disconnect;
    });
    const { container, unmount } = render(scene({}));
    const port = container.querySelector(".port-event")!;
    const boat = container.querySelector("#pa-sail")!;
    const position = boat.getAttribute("transform");
    vi.spyOn(port, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, 1200, 316));
    const clip = vi.spyOn(port.parentElement!, "getBoundingClientRect");
    clip.mockReturnValue(new DOMRect(240, 0, 720, 316));
    resize!();
    expect(boat).toHaveAttribute("display", "none");
    clip.mockReturnValue(new DOMRect(-100, 0, 1400, 316));
    resize!();
    expect(boat).not.toHaveAttribute("display");
    expect(boat.getAttribute("transform")).toBe(position);
    unmount();
    expect(disconnect).toHaveBeenCalled();
  });

  it("anima il porto, conserva il tempo dopo un acquisto e sospende la scena a riposo o con movimento ridotto", () => {
    let frame: FrameRequestCallback | undefined;
    vi.stubGlobal("requestAnimationFrame", (draw: FrameRequestCallback) => {
      frame = draw;
      return 1;
    });
    vi.stubGlobal("cancelAnimationFrame", () => {
      frame = undefined;
    });
    const { container, rerender, unmount } = render(scene({}));
    const boat = container.querySelector("#pa-sail")!;
    expect(frame).toBeUndefined();
    expect(container.querySelector("#pa-duel .gym-clash")).toBeTruthy();
    rerender(scene({}, false));
    const start = boat.getAttribute("transform");
    expect(container.querySelector("#pa-duel .gym-clash")).toBeNull();
    act(() => {
      for (let i = 1; i <= 6; i++) frame!(100 * i);
    });
    expect(container.querySelector("#pa-duel .gym-clash")).toBeTruthy();
    const moving = boat.getAttribute("transform");
    expect(moving).not.toBe(start);
    rerender(scene({ "qr-cards": 1 }, false));
    expect(boat.getAttribute("transform")).toBe(moving);
    act(() => {
      for (let i = 7; i <= 129; i++) frame!(100 * i);
    });
    expect(container.querySelector("#pa-scan")).toHaveAttribute("opacity", "1");
    expect(container.querySelector('[data-visitor="2"] .phone')).toHaveAttribute("opacity", "1");
    rerender(scene({}));
    expect(frame).toBeUndefined();
    document.documentElement.classList.add("reduce-motion");
    rerender(scene({}, false));
    expect(frame).toBeUndefined();
    expect(container.querySelector("#pa-duel .gym-clash")).toBeTruthy();
    unmount();
  });
});
