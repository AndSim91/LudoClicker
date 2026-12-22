import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { GymAthlete, GymSeat } from "./gymRoster";
import { useGymAudience } from "./useGymAudience";

const fan = (id: string): GymAthlete => ({ id, uniform: "novice", form: 1, saber: "#6fb6ff" });
const seats = (prefix: string, count = 4): GymSeat[] =>
  Array.from({ length: count }, (_, i) => turn => fan(`${prefix}-${i}-${turn}`));

const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms));

beforeEach(() => {
  vi.useFakeTimers();
  vi.spyOn(Math, "random").mockReturnValue(.9);
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
  document.documentElement.classList.remove("reduce-motion");
});

it("mantiene i posti durante le promozioni e alterna i lati ogni 30 secondi reali", () => {
  const view = renderHook(queue => useGymAudience(queue, false, true), { initialProps: seats("prima") });
  const first = view.result.current;
  wait(29_999);
  view.rerender(seats("nuovi"));
  expect(view.result.current).toBe(first);
  view.rerender(seats("ultimi"));
  wait(1);
  const next = view.result.current;
  expect(next[0].id).toBe("ultimi-0-1");
  for (const i of [1, 2, 3]) expect(next[i]).toBe(first[i]);
  wait(29_999);
  expect(view.result.current).toBe(next);
  wait(1);
  expect(view.result.current.map(p => p.id)).toEqual(["ultimi-0-1", "prima-1-0", "ultimi-2-1", "prima-3-0"]);
});

it("cambia un solo profilo sulle tribune, evita duplicati e rispetta la capienza", () => {
  const view = renderHook(queue => useGymAudience(queue, true, true), { initialProps: seats("sala") });
  const initial = view.result.current;
  const changed = seats("oggi");
  changed[0] = turn => turn === 1 ? initial[2] : fan("libero");
  view.rerender(changed);
  wait(30_000);
  expect(view.result.current.map(p => p.id)).toEqual(["libero", "sala-1-0", "sala-2-0", "sala-3-0"]);
  view.rerender([]);
  expect(view.result.current).toHaveLength(0);
  expect(vi.getTimerCount()).toBe(0);
  view.rerender(seats("nuova", 36));
  expect(view.result.current).toHaveLength(36);
});

it("annulla il ricambio fuori campo e non lo recupera al ritorno o con movimento ridotto", () => {
  const queue = seats("palestra");
  const view = renderHook(visible => useGymAudience(queue, false, visible), { initialProps: true });
  const first = view.result.current;
  wait(29_999);
  view.rerender(false);
  expect(vi.getTimerCount()).toBe(0);
  view.rerender(true);
  document.documentElement.classList.add("reduce-motion");
  wait(60_000);
  document.documentElement.classList.remove("reduce-motion");
  wait(29_999);
  expect(view.result.current).toBe(first);
  wait(1);
  expect(view.result.current[0].id).toBe("palestra-0-1");
  view.unmount();
  expect(vi.getTimerCount()).toBe(0);
});
