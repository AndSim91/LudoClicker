import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createInitialState } from "../../../game/engine";
import { GymTrophies } from "../../people/GymTrophies";
import { gymHonours } from "../../people/gymHonours";
import { MOMENT_DURATION_MS, MomentLayer } from "../MomentLayer";
import { describeGenericMoment } from "../momentContent";

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("Champion’s Arena", () => {
  it("presenta la coppa della teca e poi le else oro e azzurro in successione", () => {
    vi.useFakeTimers();
    const state = createInitialState(1000);
    state.tournaments.championsVictoryCurrentSchool = true;
    const { container } = render(<>
      <MomentLayer state={state} momentKey="victory:champions" onDismiss={vi.fn()} />
      <svg><GymTrophies won={gymHonours(state.tournaments, 0)} x={0} y={0} /></svg>
    </>);
    const scene = screen.getByRole("dialog", { name: "In cima alla Champion’s Arena" });
    const cups = container.querySelectorAll<SVGImageElement>('[data-prize="champions"] image');
    expect(cups).toHaveLength(2);
    expect(scene).toContainElement(cups[0]);
    expect(cups[0].getAttribute("href")).toEqual(cups[1].getAttribute("href"));
    expect(scene.querySelectorAll(".fd-flag")).toHaveLength(12);
    expect(scene.querySelector(".champions-hilt")).toBeNull();
    act(() => { vi.advanceTimersByTime(2700); });
    expect(scene.querySelector('image[href$="/gold.webp"]')).toBeInTheDocument();
    expect(scene.querySelector('image[href$="/azure.webp"]')).toBeNull();
    act(() => { vi.advanceTimersByTime(MOMENT_DURATION_MS - 2700); });
    expect(scene.querySelector('image[href$="/azure.webp"]')).toBeInTheDocument();
    expect(scene.querySelector(".champions-art")).toHaveTextContent(/^$/);
    expect(screen.getByRole("button", { name: "Chiudi" })).toBeVisible();
  });

  it("mostra il podio completo anche nella replica senza risultati con animazioni ridotte", () => {
    const state = createInitialState(1000);
    const content = describeGenericMoment(state, "victory:champions");
    document.documentElement.classList.add("reduce-motion");
    try {
      const { container } = render(<MomentLayer state={state} content={content} onDismiss={vi.fn()} />);
      expect(container.querySelectorAll(".champions-hilt")).toHaveLength(2);
      expect(container.querySelector('.champions-art [data-prize="champions"]')).toBeInTheDocument();
    } finally {
      document.documentElement.classList.remove("reduce-motion");
    }
  });
});
