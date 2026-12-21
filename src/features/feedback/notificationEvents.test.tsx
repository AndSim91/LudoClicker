import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { createInitialState } from "../../game/engine";
import { DayAlerts } from "../day-panel/DayAlerts";
import { MomentLayer } from "../moments/MomentLayer";
import { UpgradesView } from "../upgrades/UpgradesView";
import { AchievementToast } from "./AchievementToast";

afterEach(cleanup);

it("chiudere avvisi, traguardi e scene lascia aperta la scheda Upgrade sottostante", () => {
  const now = Date.now();
  const state = createInitialState(now, "Alex");
  const dismiss = vi.fn();
  const view = (news: boolean, scene = false) => <>
    <UpgradesView state={state} onBuyUpgrade={vi.fn()} />
    <DayAlerts onOpenDay={vi.fn()} state={news ? {
      ...state, narrative: { ...state.narrative, history: [{
        id: "repair", title: "Riparazione", definitionId: "unexpected-repair", occurredAt: now, summary: "",
      }] },
    } : state} />
    <AchievementToast state={news ? { ...state, achievements: ["emails:bronze"] } : state} />
    {scene && <MomentLayer state={state} momentKey="social" onDismiss={dismiss} />}
  </>;
  const { rerender } = render(view(false));
  fireEvent.click(screen.getAllByRole("button", { name: /^Apri dettagli/ })[0]);
  const close = screen.getByRole("button", { name: "Chiudi dettagli" });
  rerender(view(true));
  for (const name of ["Chiudi l'avviso", "Chiudi la notifica"]) {
    const button = screen.getByRole("button", { name });
    fireEvent.pointerDown(button);
    fireEvent.click(button);
    expect(close).toBeInTheDocument();
  }
  close.focus();
  rerender(view(true, true));
  const scene = screen.getByRole("button", { name: "Salta" });
  expect(scene).toHaveFocus();
  fireEvent.pointerDown(scene);
  fireEvent.keyDown(scene, { key: "Escape" });
  expect(dismiss).toHaveBeenCalledOnce();
  rerender(view(true));
  expect(close).toHaveFocus();
  fireEvent.keyDown(close, { key: "Escape" });
  expect(close).not.toBeInTheDocument();
});
