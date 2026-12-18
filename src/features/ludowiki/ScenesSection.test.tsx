import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createInitialState } from "../../game/engine";
import { getChallengers } from "../../game/cthulhu";
import { completeChallenge, createChallengeGame } from "../../game/testing/finale";
import type { GameState } from "../../game/types";
import { describeFoundation, getFoundationSceneNumbers } from "../moments/momentContent";
import { ScenesSection } from "./ScenesSection";

afterEach(cleanup);

function withScenes(): GameState {
  const initial = createInitialState(1_000, "Verifica UI");
  return {
    ...initial,
    moments: { ...initial.moments, seen: ["council", "legendary:eva-parodi"] },
    legendaryCollaborators: { ...initial.legendaryCollaborators, enrolledProfileIds: ["eva-parodi"] },
    lightInflation: { ...initial.lightInflation, increases: 2, priceMultiplier: 1.6 },
  };
}

describe("ScenesSection", () => {
  it("only lets the player replay the credits after a Cthulhu victory", () => {
    const state = createChallengeGame();
    const old = { ...state, finale: { completato: true }, moments: { ...state.moments, seen: ["finale"] } };
    const onReplay = vi.fn();
    const { rerender } = render(<ScenesSection state={old} onReplay={onReplay} />);
    expect(screen.queryByText(/Titoli di coda/)).toBeNull();
    const win = completeChallenge(old, getChallengers(old).slice(0, 6).map((athlete) => athlete.id), 1_000);
    rerender(<ScenesSection state={win} onReplay={onReplay} />);
    fireEvent.click(screen.getByText(/Titoli di coda/).parentElement!.querySelector("button")!);
    expect(onReplay).toHaveBeenCalledWith(expect.objectContaining({ kind: "finale", secretLegendaries: 24 }));
  });

  it("hides every scene not seen yet behind «???»", () => {
    const { container } = render(<ScenesSection state={createInitialState(1_000, "Verifica UI")} onReplay={vi.fn()} />);
    expect(screen.getByText("0 scene viste")).toBeVisible();
    expect(screen.getAllByLabelText("Scena da scoprire")).toHaveLength(13);
    expect(container.querySelector(".scene-art img")).toBeNull();
    expect(screen.queryByRole("button", { name: /Rivedi/ })).not.toBeInTheDocument();
  });

  it("filters to the three scenes already seen, including Lama di Luce", () => {
    const onReplay = vi.fn();
    render(<ScenesSection state={withScenes()} onReplay={onReplay} />);
    const filter = screen.getByRole("checkbox", { name: "Solo viste" });
    fireEvent.click(filter);
    expect(screen.queryByLabelText("Scena da scoprire")).not.toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: /Rivedi/ })).toHaveLength(3);
    fireEvent.click(screen.getAllByRole("button", { name: /Rivedi/ })[2]);
    expect(onReplay).toHaveBeenCalledWith(expect.objectContaining({ kind: "inflation" }));
    fireEvent.click(filter);
    expect(screen.getAllByLabelText("Scena da scoprire")).toHaveLength(10);
  });

  it("aggiorna le anteprime di Leggendario e sede senza avviare la replica", () => {
    const state = withScenes();
    state.network.schoolCount = 2;
    state.network.schools = [{ name: "Madre", city: "Genova" }, { name: "Seconda", city: "Pisa" }];
    const onReplay = vi.fn();
    const { container } = render(<ScenesSection state={state} onReplay={onReplay} />);
    const [legend, school] = screen.getAllByLabelText("Dati da mostrare");
    const preview = (choice: HTMLElement) => choice.closest("article")?.querySelector("img");
    expect(container.querySelectorAll(".scene-art img")).toHaveLength(4);
    expect(preview(legend)).toHaveAttribute("src", expect.stringMatching(/^\/assets\/scenes\/legendary\.webp\?v=[a-f0-9]{16}$/));
    expect(preview(school)).toHaveAttribute("src", expect.stringMatching(/^\/assets\/scenes\/foundation-3\.webp\?v=[a-f0-9]{16}$/));
    fireEvent.change(legend, { target: { value: "eva-parodi" } });
    fireEvent.change(school, { target: { value: "2" } });
    expect(preview(legend)).toHaveAttribute("src", expect.stringMatching(/^\/assets\/scenes\/legendary-tail\.webp\?v=[a-f0-9]{16}$/));
    expect(preview(school)).toHaveAttribute("src", expect.stringMatching(/^\/assets\/scenes\/foundation-2\.webp\?v=[a-f0-9]{16}$/));
    expect(onReplay).not.toHaveBeenCalled();
  });

  it("replays generic scenes, or a chosen Leggendario", () => {
    const onReplay = vi.fn();
    render(<ScenesSection state={withScenes()} onReplay={onReplay} />);
    expect(screen.getByText("3 scene viste")).toBeVisible();
    expect(screen.getAllByLabelText("Scena da scoprire")).toHaveLength(10);

    const buttons = screen.getAllByRole("button", { name: /Rivedi/ });
    fireEvent.click(buttons[2]);
    expect(onReplay).toHaveBeenLastCalledWith(expect.objectContaining({ kind: "inflation", increase: "+10%" }));
    // The cause is drawn again at every replay, as in September.
    const bodies = new Set(Array.from({ length: 20 }, () => {
      fireEvent.click(buttons[2]);
      return onReplay.mock.lastCall?.[0].body;
    }));
    expect(bodies.size).toBeGreaterThan(1);

    fireEvent.click(buttons[1]);
    expect(onReplay).toHaveBeenLastCalledWith(expect.objectContaining({ kind: "legendary", name: "Leggendario" }));
    fireEvent.change(screen.getByLabelText("Dati da mostrare"), { target: { value: "eva-parodi" } });
    fireEvent.click(buttons[1]);
    expect(onReplay).toHaveBeenLastCalledWith(expect.objectContaining({ kind: "legendary", name: "Eva Parodi" }));
  });
});

describe("describeFoundation", () => {
  const initial = createInitialState(1_000, "Verifica UI");
  const state: GameState = {
    ...initial,
    school: { ...initial.school, name: "Quarta", city: "Torino" },
    network: {
      ...initial.network,
      schoolCount: 3,
      schools: [
        { name: "Madre", city: "Genova", fame: 400 },
        { name: "Seconda", city: "Milano", fame: 100 },
        { name: "Terza", city: "Pisa" },
      ],
    },
  };

  it("rebuilds the scene of any sede on the map", () => {
    expect(getFoundationSceneNumbers(state)).toEqual([4, 3, 2]);
    const third = describeFoundation(state, 3);
    expect(third).toMatchObject({ number: 3, newcomerName: "Terza", newcomerCity: "Pisa", previousCity: "Milano", dropped: 0 });
    // La sede madre accende una stella e la seconda ne accende tre con la stessa Fama.
    expect(third.kind === "foundation" && third.stars.map((star) => star.light)).toEqual([1, .5, .5, .5]);
    expect(third).toMatchObject({ tally: "4 → 6 di 25" });
    expect(describeFoundation(state, 4)).toMatchObject({ newcomerName: "Quarta", previousCity: "Pisa" });
  });

  it("keeps the stars but no names in the generic scene", () => {
    const generic = describeFoundation(state, 4, { generic: true });
    expect(generic).toMatchObject({ newcomerName: "Nuova sede", newcomerCity: "", previousCity: "" });
    expect(generic.kind === "foundation" && generic.stars.map((star) => star.light)).toEqual([1, .5, .5, .5, null, null]);
  });
});
