import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createChallengeGame } from "../../game/testing/finale";
import { STORAGE_KEYS } from "../../shared/storageKeys";
import { GenoaHarbor } from "../harbor/GenoaHarbor";
import { CREDIT_GROUPS, creditStart, FAREWELL_MS, FINALE_DURATION_MS, HARBOR_MS, SPECIAL_THANKS_START_MS } from "./endingSequence";
import { MomentLayer } from "./MomentLayer";
import { describeFinale } from "./momentContent";

beforeEach(() => {
  vi.useFakeTimers();
  vi.spyOn(HTMLMediaElement.prototype, "canPlayType").mockReturnValue("probably");
  vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue(undefined);
  vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

function open(replay = false) {
  const state = createChallengeGame();
  const onDismiss = vi.fn();
  const ui = render(<MomentLayer state={state} momentKey="finale" content={replay ? describeFinale(state) : undefined}
    onDismiss={onDismiss} />);
  const audio = ui.container.querySelector("audio")!;
  expect(audio).not.toHaveAttribute("src");
  act(() => { vi.advanceTimersByTime(4_000); });
  fireEvent.click(screen.getByRole("button", { name: "Avanti" }));
  expect(audio).toHaveAttribute("src", "/assets/audio/a-story-of-ludoclicker.mp3");
  fireEvent.playing(audio);
  return { ...ui, audio, onDismiss };
}

describe("Titoli con la colonna sonora", () => {
  it("accorcia le quattro pagine dei leggendari e lascia 28 secondi alle statistiche", () => {
    expect(CREDIT_GROUPS.map(({ pageMs }) => pageMs)).toEqual([10_800, 6_800, 6_800]);
    expect(creditStart(CREDIT_GROUPS.length)).toBe(SPECIAL_THANKS_START_MS);
    expect(HARBOR_MS - FAREWELL_MS).toBe(28_000);
    expect(HARBOR_MS).toBe(83_500);
    expect(FINALE_DURATION_MS).toBe(154_920);
  });

  it("apre con lo stemma e riserva la costellazione al cielo del porto", () => {
    const { container } = open();
    expect(container.querySelector(".ending-emblem image")).toHaveAttribute("href", "/assets/ordine-emblem.webp");
    expect(container.querySelector(".ending-emblem :is(circle, line)")).toBeNull();
    expect(container.querySelectorAll(".harbor-order .harbor-star")).toHaveLength(25);
  });

  it("usa il porto condiviso con i riflessi sopra l'ombra e le onde dietro gli atleti", () => {
    const { container } = open();
    const shared = render(<GenoaHarbor />).container.querySelector("svg")!;
    const harbor = container.querySelector(".ending-harbor.genoa-harbor")!;
    expect(harbor.getAttribute("viewBox")).toBe(shared.getAttribute("viewBox"));
    expect(harbor.querySelector("image")!.getAttribute("href")).toBe(shared.querySelector("image")!.getAttribute("href"));
    expect(harbor.querySelectorAll(".genoa-beam")).toHaveLength(1);
    const layer = (selector: string) => harbor.querySelector<SVGElement>(selector)!;
    expect(layer(".harbor-shadow")).toAppearBefore(layer(".genoa-ripple"));
    expect(layer(".genoa-ripple")).toAppearBefore(layer(".genoa-waves"));
    expect(layer(".genoa-waves")).toAppearBefore(layer(".harbor-boat"));
    expect(layer(".harbor-boat")).toAppearBefore(layer(".harbor-team"));
  });

  it("mostra cinque atleti in divisa per lato e mantiene le spade estratte anche dopo il primo ascolto", () => {
    const { container, audio } = open();
    const teams = container.querySelectorAll(".harbor-team");
    expect(teams).toHaveLength(2);
    for (const team of teams) {
      expect(team.querySelectorAll(".harbor-lookout .is-long .sport-hilt")).toHaveLength(5);
      expect(team.querySelectorAll(".harbor-lookout .athlete-head")).toHaveLength(5);
      expect(team.querySelectorAll(".harbor-steps > g")).toHaveLength(10);
      expect(team.querySelectorAll('.harbor-torso:has([fill="#45cdff"])')).toHaveLength(1);
      const colors = Array.from(team.querySelectorAll<SVGGElement>(".harbor-lookout"), (el) => el.style.color);
      expect(new Set(colors).size).toBe(5);
    }
    const blades = () => Array.from(container.querySelectorAll<SVGGElement>(".harbor-lookout"), (el) => el.style.color);
    const first = blades();
    expect(container.querySelector(".harbor-shadow")).toBeInTheDocument();
    expect(container.querySelector(".harbor-boat")).toBeInTheDocument();
    fireEvent.ended(audio);
    fireEvent.playing(audio);
    expect(blades()).toEqual(first);
  });

  it("ripete soltanto la musica e il porto, anche dopo una pausa del sistema", () => {
    const { audio, onDismiss } = open();
    expect(audio.loop).toBe(false);
    fireEvent.waiting(audio);
    expect(screen.getByRole("dialog")).toHaveAttribute("data-music", "loading");
    fireEvent.playing(audio);
    fireEvent.pause(audio);
    act(() => { vi.advanceTimersByTime(FINALE_DURATION_MS); });
    fireEvent.click(screen.getByRole("button", { name: "Riprendi" }));
    expect(audio.play).toHaveBeenCalledTimes(2);
    fireEvent.playing(audio);
    act(() => { vi.advanceTimersByTime(FINALE_DURATION_MS); });
    expect(screen.getByRole("button", { name: "Salta" })).toBeVisible();
    fireEvent.ended(audio);
    expect(audio.loop).toBe(true);
    expect(audio.play).toHaveBeenCalledTimes(3);
    fireEvent.playing(audio);
    expect(screen.getByRole("dialog")).toHaveClass("is-finished");
    fireEvent.click(screen.getByRole("button", { name: "Volume della musica" }));
    fireEvent.change(screen.getByRole("slider"), { target: { value: "62" } });
    expect(audio.volume).toBe(.62);
    expect(screen.getByRole("button", { name: "Continua in modalità libera" })).toBeVisible();
    expect(onDismiss).not.toHaveBeenCalled();
  });

  it.each([0, 27])("ricorda il volume %i passando alla replica da Scene", (volume) => {
    const first = open();
    fireEvent.click(screen.getByRole("button", { name: "Volume della musica" }));
    const slider = screen.getByRole("slider", { name: "Volume della canzone" });
    fireEvent.change(slider, { target: { value: String(volume) } });
    expect(first.audio.volume).toBe(volume / 100);
    expect(localStorage.getItem(STORAGE_KEYS.creditsVolume)).toBe(String(volume));
    fireEvent.keyDown(slider, { key: "Escape" });
    expect(first.onDismiss).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Salta" }));
    expect(first.onDismiss).toHaveBeenCalledOnce();
    first.unmount();
    expect(first.audio.pause).toHaveBeenCalledOnce();
    const replay = open(true);
    expect(replay.audio.volume).toBe(volume / 100);
    expect(replay.audio.muted).toBe(volume === 0);
    fireEvent.keyDown(window, { key: "Escape" });
    expect(replay.onDismiss).toHaveBeenCalledOnce();
  });

  it("prosegue in silenzio per il tempo residuo se il file non è più disponibile", () => {
    localStorage.setItem(STORAGE_KEYS.creditsVolume, "-150");
    const { audio } = open();
    expect(audio.volume).toBe(.4);
    audio.currentTime = 31;
    fireEvent.error(audio);
    expect(screen.getByText("Musica non disponibile")).toBeVisible();
    act(() => { vi.advanceTimersByTime(FINALE_DURATION_MS - 31_001); });
    expect(screen.getByRole("button", { name: "Salta" })).toBeVisible();
    act(() => { vi.advanceTimersByTime(1); });
    expect(screen.getByRole("button", { name: "Continua in modalità libera" })).toBeVisible();
  });
});
