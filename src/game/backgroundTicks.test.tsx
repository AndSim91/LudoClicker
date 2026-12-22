import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createBackgroundTicks, type TickRequest, type TickResponse } from "./backgroundTicks";
import { createInitialState, gameReducer } from "./engine";
import { tickChanges } from "./tickChanges";
import { useGameEngine } from "./useGameEngine";

class TestWorker {
  static current: TestWorker;
  constructor() { TestWorker.current = this; }
  postMessage = vi.fn<(request: TickRequest) => void>();
  terminate = vi.fn();
  onmessage!: (event: { data: TickResponse }) => void;
  onmessageerror!: () => void;

  completeFirstTick() {
    const request = this.postMessage.mock.calls[0][0];
    if (!("initial" in request)) throw new Error("Partita iniziale mancante");
    const after = gameReducer(request.initial, request.action);
    this.onmessage({ data: { changes: structuredClone(tickChanges(request.initial, after)) } });
  }
}

function acceleratedGame() {
  const initialState = createInitialState(1_000, "Scuola");
  initialState.school.activeMembers = 1_000;
  initialState.school.nextFeeAt = 2_000;
  const { result } = renderHook(() => useGameEngine({ initialState }));
  vi.stubGlobal("Worker", TestWorker);
  act(() => result.current.setGameSpeed(5));
  act(() => vi.advanceTimersByTime(200));
  return { result, worker: TestWorker.current };
}

describe("Aggiornamenti in background", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(1_000);
    localStorage.clear();
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it("a 1× calcola in background anche il cambio mese di una scuola grande", () => {
    const initialState = createInitialState(1_000, "Scuola");
    initialState.school.activeMembers = 14_573;
    initialState.school.nextFeeAt = 2_000;
    const { result } = renderHook(() => useGameEngine({ initialState }));
    act(() => result.current.togglePause());
    vi.stubGlobal("Worker", TestWorker);
    act(() => result.current.togglePause());
    const month = result.current.state.school.currentMonth;
    act(() => vi.advanceTimersByTime(1_000));
    expect(result.current.gameSpeed).toBe(1);
    expect(TestWorker.current.postMessage).toHaveBeenCalledOnce();
    expect(result.current.state.school.currentMonth).toBe(month);
    act(() => TestWorker.current.completeFirstTick());
    expect(result.current.state.school.currentMonth).toBe(month + 1);
  });

  it("applica un solo passo anche se la risposta tarda", () => {
    const { worker, result } = acceleratedGame();
    const month = result.current.state.school.currentMonth;
    act(() => vi.advanceTimersByTime(50));
    expect(worker.postMessage).toHaveBeenCalledTimes(1);
    act(() => worker.completeFirstTick());
    expect(result.current.state.school.currentMonth).toBe(month + 1);
  });

  it("conserva un clic arrivato prima del risultato e recupera il passo sulla partita aggiornata", () => {
    const { worker, result } = acceleratedGame();
    const month = result.current.state.school.currentMonth;
    act(() => result.current.dispatch({ type: "UPDATE_PROFILE_NAME", displayName: "Cambio" }));
    act(() => worker.completeFirstTick());
    act(() => vi.advanceTimersByTime(1));
    expect(result.current.state.profile.displayName).toBe("Cambio");
    expect(result.current.state.school.currentMonth).toBe(month + 1);
  });

  it("ignora una risposta precedente alla pausa", () => {
    const { worker, result } = acceleratedGame();
    act(() => result.current.togglePause());
    const paused = result.current.state;
    expect(worker.terminate).toHaveBeenCalled();
    act(() => worker.completeFirstTick());
    expect(result.current.state).toBe(paused);
  });

  it("ripiega sul calcolo locale una sola volta in caso di errore o mancata risposta", () => {
    vi.stubGlobal("Worker", TestWorker);
    for (const fail of [true, false]) {
      const ticks = createBackgroundTicks()!;
      const worker = TestWorker.current;
      const resolve = vi.fn();
      ticks.run(createInitialState(1_000, "Scuola"), { type: "TICK", now: 2_000 }, resolve);
      if (fail) worker.onmessageerror();
      vi.advanceTimersByTime(2_100);
      worker.completeFirstTick();
      expect(resolve).toHaveBeenCalledExactlyOnceWith();
      expect(worker.terminate).toHaveBeenCalledOnce();
    }
  });
});
