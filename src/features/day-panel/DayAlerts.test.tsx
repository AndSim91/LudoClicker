import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createInitialState } from "../../game/engine";
import type { GameState } from "../../game/types";
import { PHONE_QUERY } from "../../shared/usePhone";
import { DAY_ALERT_MS, DayAlerts } from "./DayAlerts";
import { DayPanel } from "./DayPanel";

function withEvent(state: GameState, id: string, definitionId: "unexpected-repair" | "word-of-mouth", occurredAt: number): GameState {
  return {
    ...state,
    narrative: {
      ...state.narrative,
      history: [...state.narrative.history, { id, definitionId, title: `Evento ${id}`, occurredAt, summary: "" }],
    },
  };
}

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("DayAlerts", () => {
  it("su mobile mostra eventi e imprevisti solo nella giornata, mantenendo gli altri avvisi", () => {
    vi.useFakeTimers();
    vi.setSystemTime(50_000);
    vi.stubGlobal("matchMedia", (query: string) => ({ matches: query === PHONE_QUERY }));
    const initial = createInitialState(10_000);
    const { rerender } = render(<DayAlerts state={initial} onOpenDay={vi.fn()} />);
    const next = withEvent(withEvent(initial, "buono", "word-of-mouth", 50_000), "cattivo", "unexpected-repair", 50_000);
    rerender(<DayAlerts state={next} onOpenDay={vi.fn()} />);
    expect(screen.queryByRole("status", { name: "Avvisi della giornata" })).not.toBeInTheDocument();

    const cancelled: GameState = {
      ...next,
      scheduledTrials: [{
        id: "cancelled", contactId: initial.contacts[0].id, startsAt: 49_000, resolvesAt: 60_000,
        resultSeed: 1, status: "cancelled",
      }],
    };
    rerender(<DayAlerts state={cancelled} onOpenDay={vi.fn()} />);
    expect(screen.getByText("Prova annullata")).toBeVisible();
    expect(screen.queryByText("Evento buono")).not.toBeInTheDocument();
    expect(screen.queryByText("Evento cattivo")).not.toBeInTheDocument();

    rerender(<DayPanel open state={next} />);
    expect(screen.getByText("Evento buono")).toBeVisible();
    expect(screen.getByText("Evento cattivo")).toBeVisible();
  });

  it("toglie gli avvisi di evento passando a mobile e non li ripropone al ritorno", () => {
    vi.useFakeTimers();
    vi.setSystemTime(50_000);
    let phone = false;
    vi.stubGlobal("matchMedia", (query: string) => ({ matches: phone && query === PHONE_QUERY }));
    const initial = createInitialState(10_000);
    const { rerender } = render(<DayAlerts state={initial} onOpenDay={vi.fn()} />);
    const first = withEvent(initial, "desktop", "word-of-mouth", 50_000);
    rerender(<DayAlerts state={first} onOpenDay={vi.fn()} />);
    expect(screen.getByText("Evento desktop")).toBeVisible();
    phone = true;
    const second = withEvent(first, "mobile", "unexpected-repair", 50_000);
    rerender(<DayAlerts state={second} onOpenDay={vi.fn()} />);
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    phone = false;
    rerender(<DayAlerts state={second} onOpenDay={vi.fn()} />);
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("shows only what arrives after mount, for six seconds, and opens the giornata on tap", () => {
    vi.useFakeTimers();
    vi.setSystemTime(50_000);
    const onOpenDay = vi.fn();
    const before = withEvent(createInitialState(10_000), "old", "word-of-mouth", 49_000);
    const { rerender } = render(<DayAlerts state={before} onOpenDay={onOpenDay} />);
    expect(screen.queryByText("Evento old")).not.toBeInTheDocument();

    rerender(<DayAlerts state={withEvent(before, "new", "unexpected-repair", 50_000)} onOpenDay={onOpenDay} />);
    expect(screen.getByText("Evento new")).toBeVisible();
    expect(screen.getByText("Imprevisto")).toBeVisible();

    act(() => {
      vi.advanceTimersByTime(DAY_ALERT_MS);
    });
    expect(screen.queryByText("Evento new")).not.toBeInTheDocument();

    rerender(<DayAlerts state={withEvent(withEvent(before, "new", "unexpected-repair", 50_000), "next", "word-of-mouth", 56_000)} onOpenDay={onOpenDay} />);
    fireEvent.click(screen.getByText("Evento next"));
    expect(onOpenDay).toHaveBeenCalledTimes(1);
    expect(screen.queryByText("Evento next")).not.toBeInTheDocument();
  });
});
