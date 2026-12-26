import { act, cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { POSES } from "../athletePoses";
import { SectorScene } from "../SectorScene";
import { DESK_ARM } from "../typingPose";
import { OFFICE_CYCLE, typingGesture } from "./officeMotion";

afterEach(() => {
  cleanup();
  document.documentElement.classList.remove("reduce-motion");
  vi.unstubAllGlobals();
});

describe("Redazione", () => {
  it("mantiene le braccia articolate anche quando raggiunge il tasto di invio", () => {
    for (let t = 0; t < OFFICE_CYCLE; t += 1 / 30) {
      const pose = POSES.typeAtDesk(typingGesture(t));
      for (const side of ["near", "far"] as const) {
        const { shoulder, elbow, hand } = pose[side];
        expect(Math.hypot(shoulder[0] - elbow[0], shoulder[1] - elbow[1])).toBeCloseTo(DESK_ARM.upper);
        expect(Math.hypot(hand[0] - elbow[0], hand[1] - elbow[1])).toBeCloseTo(DESK_ARM[side]);
      }
    }
  });

  it("scrive e invia, poi trasforma lo stesso ufficio in Social una sola volta", () => {
    let frame: FrameRequestCallback | undefined;
    vi.stubGlobal("requestAnimationFrame", (draw: FrameRequestCallback) => {
      frame = draw;
      return 1;
    });
    vi.stubGlobal("cancelAnimationFrame", () => {
      frame = undefined;
    });
    const writing = (idle: boolean) => <SectorScene role="writing" social={false} idle={idle} />;
    const { container, rerender, unmount } = render(writing(true));
    expect(frame).toBeUndefined();
    expect(container.querySelector(".athlete-at-desk")).toBeTruthy();
    expect(container.querySelector(".athlete-at-desk .athlete-head")).toBeTruthy();
    expect(container.querySelector(".editorial-scene .genoa-harbor")).toBeTruthy();
    expect(container.querySelectorAll(".desk-beam, .genoa-beam")).toHaveLength(1);
    document.documentElement.classList.add("reduce-motion");
    rerender(writing(false));
    expect(frame).toBeUndefined();
    rerender(writing(true));
    document.documentElement.classList.remove("reduce-motion");
    rerender(writing(false));
    const flyer = container.querySelector("#rd-flyer");
    expect(flyer).toHaveAttribute("opacity", "0");
    for (let i = 1; i <= 53; i++) frame!(100 * i);
    expect(flyer).toHaveAttribute("opacity", "1");
    expect(container.querySelector("#rd-sent")).toHaveAttribute("opacity", "1");
    expect(container.querySelector("#rd-wing-a")).toHaveAttribute("d");
    const desk = container.querySelector(".athlete-at-desk");
    rerender(<SectorScene role="writing" social idle={false} />);
    expect(container.querySelector(".athlete-at-desk")).toBe(desk);
    const stand = container.querySelector("#rd-stand");
    expect(stand).toHaveAttribute("opacity", "0");
    let tick = 0;
    const advanceTo = (seconds: number) =>
      act(() => {
        while (tick <= Math.round(seconds * 10)) frame!(5400 + 100 * tick++);
      });
    advanceTo(3.2);
    expect(stand).toHaveAttribute("opacity", "1");
    expect(container.querySelector("#rd-headset")).toHaveAttribute("opacity", "1");
    expect(container.querySelector("#rd-bout-art .gym-clash")).toBeTruthy();
    expect(container.querySelectorAll(".gym-fighter")).toHaveLength(2);
    expect(container.querySelectorAll('use[href="#rd-bout-art"]')).toHaveLength(2);
    advanceTo(6.6);
    expect(flyer).toHaveAttribute("opacity", "1");
    expect(container.querySelector("#rd-posted")).toHaveAttribute("opacity", "0");
    advanceTo(8.1);
    expect(flyer).toHaveAttribute("opacity", "0");
    expect(container.querySelector("#rd-published")).toHaveAttribute("opacity", "1");
    expect(container.querySelector("#rd-posted")).toHaveAttribute("opacity", "1");
    expect(container.querySelector("#rd-like-0")).toHaveAttribute("opacity", "1");
    advanceTo(12.7);
    expect(stand).toHaveAttribute("opacity", "1");
    expect(container.querySelector("#rd-published")).toHaveAttribute("opacity", "0");
    unmount();
    expect(frame).toBeUndefined();
  });

  it("mostra subito lo studio se Social è già sbloccato all'apertura del settore", () => {
    const { container } = render(<SectorScene role="writing" social idle={false} />);
    expect(container.querySelector("#rd-video")).toHaveAttribute("opacity", "1");
    expect(container.querySelector("#rd-stand")).toHaveAttribute("opacity", "1");
    expect(container.querySelector("#rd-headset")).toHaveAttribute("opacity", "1");
    expect(container.querySelector("#rd-stationery")).toHaveAttribute("opacity", "0");
  });

  it("aggiorna solo le cifre cambiate e conserva il totale anche oltre cinque cifre", () => {
    const studio = (followers: number) => <SectorScene role="writing" social idle followers={followers} />;
    const { container, rerender } = render(<SectorScene role="writing" social={false} idle followers={12} />);
    expect(container.querySelector(".follower-counter")).toBeNull();
    rerender(studio(0));
    const counter = container.querySelector(".follower-counter")!;
    expect(counter).toHaveTextContent(/^0$/);
    rerender(studio(1368));
    const first = counter.querySelector("text");
    rerender(studio(1369));
    expect(counter).toHaveTextContent(/^1369$/);
    expect(counter.querySelector("text")).toBe(first);
    rerender(studio(1_234_567));
    expect(counter).toHaveTextContent(/^1234567$/);
  });

  it("mostra il duello pubblicato anche con le animazioni disattivate", () => {
    const schedule = vi.fn();
    vi.stubGlobal("requestAnimationFrame", schedule);
    document.documentElement.classList.add("reduce-motion");
    const { container } = render(<SectorScene role="writing" social idle={false} />);
    expect(schedule).not.toHaveBeenCalled();
    expect(container.querySelector("#rd-posted")).toHaveAttribute("opacity", "1");
    expect(container.querySelector("#rd-bout-art .gym-clash")).toBeTruthy();
  });
});
