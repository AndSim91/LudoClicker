import { act, cleanup, fireEvent, renderHook } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { createChallengeGame } from "../../game/testing/finale";
import { getChallengers } from "../../game/cthulhu";
import { beatDuration, RECOVERY_MS } from "../../game/cthulhuRitual";
import { actionPose, EXCHANGE_MS, PREPARE_MS, ritualMove } from "./cthulhuChoreography";
import { STRIKES } from "../arena/boutChoreography";
import { cthulhuLineup } from "./cthulhuLineup";
import { ritualCues } from "./cthulhuCues";
import { useSealBeat } from "./useSealBeat";

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

it("shows the acting athlete for three turns and the team for the last two", () => {
  const state = createChallengeGame();
  const ids = getChallengers(state).slice(0, 6).map((person) => person.id).reverse();
  const cues = ritualCues(cthulhuLineup(state, ids));
  expect(cues).toHaveLength(20);
  expect(cues[0].name).toBe(getChallengers(state)[5].name);
  for (let i = 0; i < 6; i++) {
    const personal = cues.filter((item) => item.active === i);
    expect(personal).toHaveLength(3);
    const athlete = getChallengers(state).find((person) => person.id === ids[i]);
    expect(personal.every((step) => step.name === athlete?.name)).toBe(true);
  }
  expect(cues.slice(18).every((item) => item.active === undefined && item.name === 'I sei dell’Ordine')).toBe(true);
});

it("plays every Arena motion and only reaches the tentacle on successful beats", () => {
  const moves = Array.from({ length: 18 }, (_, i) => ritualMove(i));
  expect(new Set(moves.map(({ contact }) => contact.y))).toEqual(new Set(STRIKES.map((strike) => strike.y)));
  for (const move of moves) {
    expect(actionPose(move, undefined, PREPARE_MS, false).tip.y).toBeLessThan(150);
    for (const timing of ["perfect", "good"] as const) {
      const pose = actionPose(move, timing, move.duration, false);
      expect(pose.step + pose.tip.x).toBeCloseTo(move.contact.x);
      expect(pose.tip.y).toBeCloseTo(move.contact.y);
      expect(pose.trail).toBeTruthy();
      expect(actionPose(move, timing, RECOVERY_MS, false).step).toBe(0);
      expect(actionPose(move, timing, move.duration, true).step).toBe(0);
    }
    for (const timing of ["early", "late", "miss"] as const) {
      const pose = actionPose(move, timing, move.duration, false);
      expect(pose.step + pose.tip.x).toBeLessThan(move.contact.x);
      expect(pose.trail).toBeUndefined();
    }
  }
});

it("varies the two-handed poses without changing the timing of the ritual", () => {
  const turns = Array.from({ length: 18 }, (_, i) => ritualMove(i));
  const gestures = turns.filter((move) => move.gesture);
  expect(new Set(gestures.map((move) => move.gesture))).toEqual(new Set([
    "sweep", "overhead", "diagonal", "rising", "whirl",
  ]));
  for (const move of gestures) {
    const pose = actionPose(move, "perfect", move.duration * .7, false);
    expect(pose.edge).toBeTruthy();
    expect(pose.edge).not.toContain("NaN");
    expect(Boolean(pose.other)).toBe(move.gesture !== "whirl");
    expect(actionPose(move, "early", move.duration, false).edge).toBeUndefined();
    expect(actionPose(move, "good", RECOVERY_MS, false).tip).toEqual({ x: 18, y: 76 });
  }
});

it("lands in time and meets the moving tentacle twice on a successful exchange", () => {
  const leap = ritualMove(1);
  expect(actionPose(leap, "perfect", leap.duration / 2, false).jump).toBe(1);
  expect(actionPose(leap, "perfect", leap.duration, false).jump).toBe(0);
  expect(actionPose(leap, "miss", leap.duration / 2, false).jump).toBe(0);

  const exchange = ritualMove(3);
  const first = actionPose(exchange, "good", EXCHANGE_MS, false);
  expect(first.step + first.tip.x).toBeCloseTo(first.contact.x);
  expect(first.tip.y).toBeCloseTo(first.contact.y);
  expect(first.contact.x).toBeLessThan(exchange.contact.x);
  const early = actionPose(exchange, "early", EXCHANGE_MS, false);
  expect(early.step + early.tip.x).toBeLessThan(early.contact.x);
  for (const turn of [18, 19]) {
    for (let i = 0; i < 6; i++) {
      const group = ritualMove(turn, i);
      expect(group.leap || group.opening).toBeFalsy();
    }
  }
});

it("uses the same clock for keyboard and pointer, and only counts the first press", () => {
  vi.useFakeTimers();
  const play = vi.fn();
  const { result, rerender } = renderHook(({ active, index }) => useSealBeat(index, active, play),
    { initialProps: { active: false, index: 0 } });
  result.current.ring.current = document.createElementNS("http://www.w3.org/2000/svg", "g");
  rerender({ active: true, index: 0 });
  act(() => vi.advanceTimersByTime(beatDuration(0)));
  fireEvent.keyDown(window, { code: "Space", repeat: true });
  expect(play).not.toHaveBeenCalled();
  fireEvent.keyDown(window, { code: "Space" });
  result.current.strike();
  expect(play).toHaveBeenCalledExactlyOnceWith(0);
  rerender({ active: true, index: 1 });
  act(() => vi.advanceTimersByTime(beatDuration(1) + 600));
  expect(play).toHaveBeenCalledTimes(2);
  expect(play).toHaveBeenLastCalledWith(null);
  rerender({ active: true, index: 2 });
  rerender({ active: false, index: 2 });
  act(() => vi.advanceTimersByTime(5000));
  expect(play).toHaveBeenCalledTimes(2);
});
