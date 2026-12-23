import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi, onTestFinished } from "vitest";
import { getTickStepMs, useAppPreferences } from "./useAppPreferences";

describe("contatore FPS", () => {
  it("sul telefono parte nascosto e rispetta la scelta esplicita al riavvio", () => {
    vi.stubGlobal("matchMedia", () => ({ matches: true }));
    onTestFinished(() => {
      vi.unstubAllGlobals();
    });
    const first = renderHook(useAppPreferences);
    expect(first.result.current.showFps).toBe(false);
    act(() => first.result.current.setShowFps(true));
    first.unmount();
    const next = renderHook(useAppPreferences);
    expect(next.result.current.showFps).toBe(true);
    next.unmount();
  });

  it("è visibile di default anche se la vecchia versione salvava false all'avvio", () => {
    localStorage.setItem("ludoclicker.show-fps", "false");
    const { result, unmount } = renderHook(useAppPreferences);
    expect(result.current.showFps).toBe(true);
    unmount();
  });

  it("ricorda la disattivazione dalle impostazioni al riavvio", () => {
    const first = renderHook(useAppPreferences);
    expect(first.result.current.showFps).toBe(true);
    act(() => first.result.current.setShowFps(false));
    first.unmount();

    const next = renderHook(useAppPreferences);
    expect(next.result.current.showFps).toBe(false);
    next.unmount();
  });
});

describe("game rhythm per display mode", () => {
  it("runs at 0,5 s with the animations and 1 s without, in both themes", () => {
    expect(getTickStepMs(true, false)).toBe(500);
    expect(getTickStepMs(false, false)).toBe(500);
    expect(getTickStepMs(true, true)).toBe(1_000);
    expect(getTickStepMs(false, true)).toBe(1_000);
  });
});
