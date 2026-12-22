import { act, cleanup, fireEvent, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { GymAthlete, GymSeat } from "./gymRoster";
import { useGymAudience } from "./useGymAudience";

const fan = (id: string): GymAthlete => ({ id, uniform: "novice", form: 1, saber: "#6fb6ff" });
const seats = (prefix: string, count = 4): GymSeat[] =>
  Array.from({ length: count }, (_, i) => turn => fan(`${prefix}-${i}-${turn}`));

const root = { current: document.createElement("div") };
const theme = document.documentElement.dataset.theme;
const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms));
const watch = (i: number) => root.current.querySelectorAll(".gym-onlooker")[i];

beforeEach(() => {
  vi.useFakeTimers();
  vi.spyOn(Math, "random").mockReturnValue(0);
  document.documentElement.dataset.theme = "dark";
  root.current.innerHTML = '<div class="gym-onlooker"><span></span></div>'.repeat(4);
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
  document.documentElement.classList.remove("reduce-motion");
  if (theme === undefined) delete document.documentElement.dataset.theme;
  else document.documentElement.dataset.theme = theme;
});

it("mantiene i posti durante le promozioni e alterna i lati alla fine del movimento", () => {
  const view = renderHook(queue => useGymAudience(queue, false, true, root), { initialProps: seats("prima") });
  const first = view.result.current;
  wait(29_999);
  view.rerender(seats("nuovi"));
  fireEvent.animationIteration(watch(0));
  expect(view.result.current).toBe(first);
  wait(1);
  view.rerender(seats("ultimi"));
  fireEvent.animationIteration(watch(1));
  fireEvent.animationIteration(watch(0).firstElementChild!);
  expect(view.result.current).toBe(first);
  fireEvent.animationIteration(watch(0));
  const next = view.result.current;
  expect(next[0].id).toBe("ultimi-0-1");
  for (const i of [1, 2, 3]) expect(next[i]).toBe(first[i]);
  wait(30_000);
  fireEvent.animationIteration(watch(0));
  expect(view.result.current).toBe(next);
  fireEvent.animationIteration(watch(2));
  expect(view.result.current.map(p => p.id)).toEqual(["ultimi-0-1", "prima-1-0", "ultimi-2-1", "prima-3-0"]);
});

it("cambia un solo profilo sulle tribune, evita duplicati e rispetta la capienza", () => {
  const view = renderHook(queue => useGymAudience(queue, true, true, root), { initialProps: seats("sala") });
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
  const view = renderHook(visible => useGymAudience(queue, false, visible, root), { initialProps: true });
  const first = view.result.current;
  wait(30_000);
  view.rerender(false);
  fireEvent.animationIteration(watch(0));
  expect(vi.getTimerCount()).toBe(0);
  view.rerender(true);
  document.documentElement.classList.add("reduce-motion");
  wait(60_000);
  fireEvent.animationIteration(watch(0));
  document.documentElement.classList.remove("reduce-motion");
  wait(29_999);
  fireEvent.animationIteration(watch(0));
  expect(view.result.current).toBe(first);
  wait(1);
  fireEvent.animationIteration(watch(0));
  expect(view.result.current[0].id).toBe("palestra-0-1");
  view.unmount();
  expect(vi.getTimerCount()).toBe(0);
});
