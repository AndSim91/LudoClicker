import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createInitialState } from "../../game/engine";
import { SOCIAL_MOMENT } from "../../game/moments";
import { EditorialScene } from "../people/editorial/EditorialScene";
import { MomentLayer, MOMENT_DURATION_MS } from "./MomentLayer";
import { describeGenericMoment } from "./momentContent";

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  document.documentElement.classList.remove("reduce-motion");
});

describe("Il primo post", () => {
  it("pubblica il duello prima di contare i follower e tiene separato il video del settore", () => {
    vi.useFakeTimers();
    const state = createInitialState(1_000, "Verifica UI");
    state.unlocks.social = true;
    state.school.fame = 103;
    state.school.followers = 47;
    const { container } = render(<>
      <EditorialScene active={false} social />
      <MomentLayer state={state} momentKey={SOCIAL_MOMENT} onDismiss={vi.fn()} />
    </>);
    const scene = screen.getByRole("dialog", { name: "La Redazione diventa Social" });
    const count = scene.querySelector(".social-count")!;
    expect(container.querySelectorAll("#rd-bout-art")).toHaveLength(1);
    expect(scene.querySelectorAll('use[href="#post-rd-bout-art"]')).toHaveLength(2);
    expect(scene.querySelector("#post-rd-posted")).toHaveAttribute("opacity", "0");
    expect(count.textContent).toBe("0");
    act(() => { vi.advanceTimersByTime(5_000); });
    expect(scene.querySelector("#post-rd-published")).toHaveAttribute("opacity", "1");
    expect(Number(count.textContent)).toBeGreaterThan(0);
    expect(Number(count.textContent)).toBeLessThan(47);
    act(() => { vi.advanceTimersByTime(MOMENT_DURATION_MS - 5_000); });
    expect(count.textContent).toBe("47");
    expect(scene.querySelector("#post-rd-bout-art .gym-clash")).toBeInTheDocument();
    expect(state.school.followers).toBe(47);
  });

  it.each([[true, 1234567, "1.234.567"], [false, 0, "0"]] as const)(
    "replica in LudoWiki con Social attivo = %s e animazioni ridotte",
    (social, followers, expected) => {
      document.documentElement.classList.add("reduce-motion");
      const state = createInitialState(1_000, "Verifica UI");
      state.unlocks.social = social;
      state.school.fame = 123;
      state.school.followers = followers;
      const content = describeGenericMoment(state, SOCIAL_MOMENT);
      const { container } = render(<MomentLayer state={state} content={content} onDismiss={vi.fn()} />);
      expect(container.querySelector(".social-count")?.textContent).toBe(expected);
      expect(container.querySelector("#post-rd-posted")).toHaveAttribute("opacity", "1");
      expect(screen.getByRole("button", { name: "Chiudi" })).toBeVisible();
    },
  );
});
