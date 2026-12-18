import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createInitialState } from "../../../game/engine";
import { LIGHT_INFLATION_MOMENT, processSeptemberLightInflation } from "../../../game/lightInflation";
import { formatCurrency } from "../../../shared/formatters";
import { MomentLayer } from "../MomentLayer";
import { describeGenericMoment, describeMoment } from "../momentContent";
import { CUP, cupPose, HIT, inflationImpact, stampPose, STAMP_ANCHOR } from "./sequence";

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  document.documentElement.classList.remove("reduce-motion");
});

function september(purchased: number) {
  const state = createInitialState(1_000);
  state.school.currentMonth = 33;
  // Il prezzo era già raddoppiato in passato. Il nuovo rincaro dipende dagli acquisti dell'anno.
  state.lightInflation.priceMultiplier = 2;
  state.lightInflation.swordsBeforePurchases = 30;
  state.lightInflation.purchasedSwords = purchased;
  return processSeptemberLightInflation(state, 2_000);
}

describe("Inflazione di Luce", () => {
  it("al +53% il timbro colpisce la nuova impronta prima che compaia il prezzo aggiornato", () => {
    vi.useFakeTimers();
    const state = september(43);
    const content = describeMoment(state, LIGHT_INFLATION_MOMENT);
    expect(content).toMatchObject({ rate: .53 });
    const { container } = render(<MomentLayer state={state} momentKey={LIGHT_INFLATION_MOMENT} onDismiss={vi.fn()} />);
    act(() => { vi.advanceTimersByTime(HIT * 1000 + 80); });
    const stamp = container.querySelector('image[href$="/stamp.webp"]');
    expect(stamp?.parentElement?.getAttribute("transform")).toContain(STAMP_ANCHOR);
    expect(container.querySelector('[mask="url(#ld-ink)"]')).toHaveAttribute("transform", STAMP_ANCHOR);
    const price = container.querySelector('.ld-office text[fill="#0e4346"]');
    expect(price).toHaveAttribute("opacity", "0");
    act(() => { vi.advanceTimersByTime(1000); });
    expect(stamp).not.toBeInTheDocument();
    expect(price).toHaveAttribute("opacity", "1");
  });

  it("aumenta la corsa del timbro e il sobbalzo a ogni punto percentuale, senza spostare l'impronta", () => {
    let previous = inflationImpact(.1);
    for (let percent = 11; percent <= 100; percent++) {
      const current = inflationImpact(percent / 100);
      expect(stampPose(-.16, current).y).toBeLessThan(stampPose(-.16, previous).y);
      expect(stampPose(0, current)).toMatchObject({ x: 0, scale: 1, angle: 0 });
      expect(stampPose(0, current).y).toBeCloseTo(0);
      expect(cupPose(.12, current).y).toBeLessThan(cupPose(.12, previous).y);
      expect(current.spills).toBe(percent === 100);
      if (!current.spills) expect(cupPose(2, current).y).toBe(CUP.y);
      previous = current;
    }
  });

  it.each([
    { purchased: 89, rate: .99, duration: 7240, spills: false },
    { purchased: 90, rate: 1, duration: 8240, spills: true },
  ])("con un rincaro annuo di $rate mostra il finale corretto dopo $duration ms", ({ purchased, rate, duration, spills }) => {
    vi.useFakeTimers();
    const state = september(purchased);
    expect(describeMoment(state, LIGHT_INFLATION_MOMENT)).toMatchObject({ rate, oldPrice: formatCurrency(660) });
    const { container } = render(<MomentLayer state={state} momentKey={LIGHT_INFLATION_MOMENT} onDismiss={vi.fn()} />);
    act(() => { vi.advanceTimersByTime(HIT * 1000 - 100); });
    expect(container.querySelector(".ld-cup")).toBeInTheDocument();
    expect(container.querySelector(".ld-spill")).toBeNull();
    act(() => { vi.advanceTimersByTime(duration - HIT * 1000 + 99); });
    expect(screen.getByRole("button", { name: "Salta" })).toBeVisible();
    act(() => { vi.advanceTimersByTime(1); });
    expect(screen.getByRole("button", { name: "Chiudi" })).toBeVisible();
    expect(container.querySelector(".ld-office")).toHaveTextContent(`+${rate * 100}%`);
    expect(!!container.querySelector(".ld-spill")).toBe(spills);
    expect(!!container.querySelector(".ld-cup")).toBe(!spills);
  });

  it("con movimento ridotto mostra subito il caffè rovesciato al +100%, ma in LudoWiki resta il +10%", () => {
    document.documentElement.classList.add("reduce-motion");
    const state = september(100);
    const { container } = render(<MomentLayer state={state} momentKey={LIGHT_INFLATION_MOMENT} onDismiss={vi.fn()} />);
    expect(screen.getByRole("button", { name: "Chiudi" })).toBeVisible();
    expect(container.querySelector(".ld-spill")).toBeInTheDocument();
    expect(describeGenericMoment(state, LIGHT_INFLATION_MOMENT)).toMatchObject({ rate: .1, increase: "+10%" });
  });
});
