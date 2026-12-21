import { act, cleanup, fireEvent, render, renderHook, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createInitialState } from "../../game/engine";
import type { GameState } from "../../game/types";
import { PHONE_QUERY } from "../../shared/usePhone";
import { DAY_ALERT_MS, DayAlerts } from "./DayAlerts";
import { DayPanel } from "./DayPanel";
import { DAY_NOTIFICATION_VISIBILITY_MS, selectDayNotifications } from "./dayNotifications";
import { usePhoneDayUpdates } from "./usePhoneDayUpdates";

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
  it("su mobile tutte le notifiche, incluse le prove annullate, restano nella giornata", () => {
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
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    expect(screen.queryByText("Prova annullata")).not.toBeInTheDocument();

    rerender(<DayPanel open state={cancelled} />);
    expect(screen.getByText("Prova annullata")).toBeVisible();
    expect(screen.getByText("Evento buono")).toBeVisible();
    expect(screen.getByText("Evento cattivo")).toBeVisible();
  });

  it("raccoglie i nuovi traguardi e i contatori senza duplicarli né riproporli dopo la scadenza", () => {
    const initial = createInitialState(10_000);
    const now = 50_000;
    const { result, rerender } = renderHook(
      (state: GameState) => usePhoneDayUpdates(true, state, () => now),
      { initialProps: initial },
    );
    expect(result.current).toEqual([]);
    const next: GameState = {
      ...initial,
      achievements: [...initial.achievements, "people-met:silver"],
      school: { ...initial.school, currentMonth: initial.school.currentMonth + 1 },
      statistics: { ...initial.statistics, eurosEarned: initial.statistics.eurosEarned + 480 },
      player: { ...initial.player, flow: { meter: 55, updatedAt: now }, perfectPhrases: 1 },
    };
    rerender(next);
    rerender({ ...next, player: { ...next.player, perfectPhrases: 2 } });
    const cards = selectDayNotifications(next, now, result.current);
    expect(cards.filter(card => card.kind === "achievement")).toHaveLength(1);
    expect(cards.filter(card => card.kind === "feedback").map(card => card.title).sort()).toEqual(
      ["+480 €", "Flusso ×3", "Frase perfetta!"],
    );
    const later = now + DAY_NOTIFICATION_VISIBILITY_MS;
    expect(selectDayNotifications(next, later, result.current)).toEqual(selectDayNotifications(next, later));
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
