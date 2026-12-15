import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { calculateReptileMinigameBonus } from "../../game/reptilePreparation";
import { ReptileIncidentsLayer } from "./ReptileIncidentsLayer";
import { INCIDENT_DAY_MS, planIncidentDay } from "./reptileIncidentPlan";
import { clearIncidentsAttempt, getIncidentsStorageKey, readIncidentsAttempt, storeIncidentsAttempt } from "./reptileUi";

const editionId = "test-edition";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  clearIncidentsAttempt(editionId);
});

function openDay(mode: "play" | "tutorial") {
  let frame: FrameRequestCallback;
  vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => { frame = callback; return 1; });
  vi.stubGlobal("cancelAnimationFrame", vi.fn());
  vi.spyOn(Math, "random").mockReturnValue(0.5);
  const onFinish = vi.fn();
  const { container } = render(<ReptileIncidentsLayer
    mode={mode} editionId={editionId} sectors={["social", "events", "equipment", "instructors"]}
    names={{}} onFinish={onFinish} onClose={vi.fn()} onPlay={vi.fn()}
  />);
  const step = (at: number) => act(() => frame(at));
  const hit = () => fireEvent.pointerDown(container.querySelector(".reptile-incident")!);
  return { onFinish, step, hit };
}

it("salva il punteggio della giornata intera fin dal primo imprevisto", () => {
  const { step, hit, onFinish } = openDay("play");
  const day = planIncidentDay();
  step(0);
  step(day.events[0].at);
  hit();
  const interrupted = readIncidentsAttempt(editionId);
  expect(interrupted).toEqual({ score: 1, available: day.available });
  expect(calculateReptileMinigameBonus(interrupted.score, interrupted.available)).toBeLessThan(25);
  for (const event of day.events.slice(1)) {
    step(event.at);
    hit();
  }
  step(INCIDENT_DAY_MS);
  expect(readIncidentsAttempt(editionId)).toEqual({ score: day.available, available: day.available });
  fireEvent.click(screen.getByRole("button", { name: "Torna al torneo" }));
  expect(onFinish).toHaveBeenCalledWith(day.available, day.available);
});

it("non assegna il massimo a una vecchia partita interrotta sul primo punto", () => {
  localStorage.setItem(getIncidentsStorageKey(editionId), JSON.stringify({ score: 1, available: 1 }));
  const attempt = readIncidentsAttempt(editionId);
  expect(attempt.score).toBe(1);
  expect(calculateReptileMinigameBonus(attempt.score, attempt.available)).toBeLessThan(25);
  storeIncidentsAttempt(editionId, 1, 1);
  expect(readIncidentsAttempt(editionId)).toEqual(attempt);
});

it("il tutorial non apre un tentativo ufficiale", () => {
  const { step } = openDay("tutorial");
  fireEvent.click(screen.getByRole("button", { name: "Inizia il tutorial" }));
  step(performance.now() + 1_000);
  expect(localStorage.getItem(getIncidentsStorageKey(editionId))).toBeNull();
});
