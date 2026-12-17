import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createInitialState } from "../../../game/engine";
import type { TournamentParticipant, TournamentResult } from "../../../game/types";
import { GymTrophies } from "../../people/GymTrophies";
import { MOMENT_DURATION_MS, MomentLayer } from "../MomentLayer";
import { describeGenericMoment, describeMoment } from "../momentContent";

function participant(id: string, rarity: TournamentParticipant["rarity"]): TournamentParticipant {
  return {
    id, ownedContactId: id, firstName: id, lastName: "Prova", schoolName: "Ordine", city: "Genova",
    rarity, numericForms: 3, knownFormIds: ["form-3-long"], experience: 1, arenaBase: 300, styleBase: 300,
    arenaPreparation: 1200, stylePreparation: 1200, condition: 1,
  };
}

function national(): TournamentResult {
  return {
    id: "nazionale", level: "national", season: 1, completedAt: 1000,
    participants: [
      { ...participant("Ospite", "rare"), ownedContactId: undefined },
      { ...participant("Ada", "common"), knownFormIds: ["form-2"] },
      participant("Eva", "legendary"), participant("Marco", "secret-legendary"),
    ],
    arenaRanking: ["Marco"], styleRanking: ["Eva"], matches: [], groupStandings: [], arenaPodium: [],
    stylePodium: [], qualifiers: [], rewards: [], secretLegendaryDefeatedIds: [],
  };
}

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("Campioni d’Italia", () => {
  it("ferma la foto sui vincitori e usa la stessa coppa della palestra", () => {
    vi.useFakeTimers();
    const state = createInitialState(1000);
    state.tournaments.results.push(national());
    state.tournaments.firstSchoolTournamentMonth = 12;
    const { container } = render(<>
      <MomentLayer state={state} momentKey="victory:national" onDismiss={vi.fn()} />
      <svg><GymTrophies won={new Set(["national"])} x={0} y={0} /></svg>
    </>);
    const scene = screen.getByRole("dialog", { name: "Campioni d’Italia" });
    expect(scene).toHaveTextContent("Titolo per Marco Prova e Eva Prova.");
    const team = scene.querySelectorAll(".national-photo .athlete-figure");
    expect(team).toHaveLength(4);
    expect(team[0].querySelector('[data-uniform="initiate"]')).toBeInTheDocument();
    expect(team[1].querySelector('[fill="#ef4545"]')).toBeInTheDocument();
    expect(team[2].querySelector('[fill="#ffda37"]')).toBeInTheDocument();
    expect(scene.querySelector('[data-prize="school"]')).toBeInTheDocument();
    expect(scene.querySelector('[data-prize="academy"]')).toBeNull();
    act(() => { vi.advanceTimersByTime(MOMENT_DURATION_MS); });
    expect(screen.getByRole("button", { name: "Chiudi" })).toBeVisible();
    const cups = container.querySelectorAll('[data-prize="national"]');
    expect(cups).toHaveLength(3); // fotografia, primo piano della teca, palestra
    const design = (cup: Element) => cup.innerHTML.replaceAll(cup.querySelector("linearGradient")!.id, "gold");
    expect(cups[2].querySelector('image[href="/assets/orders/onde.webp"]')).toBeInTheDocument();
    expect(design(cups[0])).toBe(design(cups[2]));
    expect(design(cups[1])).toBe(design(cups[2]));
  });

  it("una doppietta occupa un solo posto e la replica generica non richiede risultati", () => {
    const state = createInitialState(1000);
    const result = national();
    result.styleRanking = result.arenaRanking;
    state.tournaments.results.push(result);
    const live = describeMoment(state, "victory:national");
    expect(live).toMatchObject({ photo: { uniforms: ["#ffda37", "#ef4545", "initiate", "#32b87c"] } });
    state.tournaments.results = [];
    const replay = describeGenericMoment(state, "victory:national");
    const { container } = render(<MomentLayer state={state} content={replay} onDismiss={vi.fn()} />);
    expect(container.querySelectorAll(".national-photo .athlete-figure")).toHaveLength(4);
    expect(container).not.toHaveTextContent("Marco Prova");
  });

  it("lascia la scena dei tornei successivi separata dal Nazionale", () => {
    const { container } = render(<MomentLayer state={createInitialState(1000)} momentKey="victory:champions" onDismiss={vi.fn()} />);
    expect(container.querySelector(".national-art")).toBeNull();
  });
});
