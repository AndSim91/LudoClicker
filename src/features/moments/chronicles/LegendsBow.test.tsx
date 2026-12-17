import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createInitialState } from "../../../game/engine";
import type { TournamentParticipant } from "../../../game/types";
import { MOMENT_DURATION_MS, MomentLayer } from "../MomentLayer";
import { describeGenericMoment, describeMoment } from "../momentContent";

const key = "victory:chronicles";

function participant(id: string, rarity: TournamentParticipant["rarity"]): TournamentParticipant {
  return {
    id, ownedContactId: id === "Ospite" ? undefined : id, firstName: id, lastName: "Serra",
    schoolName: "Scuola", city: "Genova", rarity, numericForms: 4, knownFormIds: ["form-4-long"],
    experience: 1, arenaBase: 300, styleBase: 300, arenaPreparation: 1200, stylePreparation: 1200, condition: 1,
  };
}

function victory(arena: string, style: string) {
  const state = createInitialState(1000);
  state.tournaments.results.push({
    id: "finale", level: "chronicles", season: 1, completedAt: 1000,
    participants: [participant("Ospite", "rare"), participant("Eva", "legendary"), participant("Luca", "secret-legendary")],
    arenaRanking: [arena], styleRanking: [style], matches: [], groupStandings: [], arenaPodium: [],
    stylePodium: [], qualifiers: [], rewards: [], secretLegendaryDefeatedIds: [],
  });
  return state;
}

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("L’inchino delle Leggende", () => {
  it("fa avanzare insieme i due vincitori e lascia accese solo le loro lame", () => {
    vi.useFakeTimers();
    render(<MomentLayer state={victory("Eva", "Luca")} momentKey={key} onDismiss={vi.fn()} />);
    const scene = screen.getByRole("dialog", { name: "Una pagina nelle Chronicles" });
    expect(scene).toHaveTextContent("Le Leggende di LudoSport si inchinano a Eva Serra e Luca Serra.");
    expect(scene.querySelectorAll(".bow-legend .sport-glow")).toHaveLength(6);
    expect(scene.querySelectorAll(".bow-champion .sport-glow")).toHaveLength(0);
    const start = [...scene.querySelectorAll(".bow-champion")].map(node => node.getAttribute("transform"));
    act(() => vi.advanceTimersByTime(MOMENT_DURATION_MS));
    const winners = scene.querySelectorAll(".bow-champion");
    expect(winners).toHaveLength(2);
    winners.forEach((node, i) => expect(node.getAttribute("transform")).not.toBe(start[i]));
    expect(scene.querySelectorAll(".bow-legend .sport-glow")).toHaveLength(0);
    expect(scene.querySelectorAll(".bow-champion .sport-glow")).toHaveLength(2);
    expect(winners[0].querySelector('[fill="#ffda37"]')).toBeInTheDocument();
    expect(winners[1].querySelector('[fill="#ef4545"]')).toBeInTheDocument();
  });

  it.each([["Eva", "Ospite"], ["Ospite", "Eva"], ["Eva", "Eva"]])("mostra una volta la vincitrice con Arena %s e Stile %s", (arena, style) => {
    const content = describeMoment(victory(arena, style), key);
    expect(content.body).toBe("Le Leggende di LudoSport si inchinano a Eva Serra.");
    expect(content.kind === "victory" && content.champions).toHaveLength(1);
  });

  it("rivede la scena anonima dalla LudoWiki", () => {
    const state = victory("Eva", "Luca");
    const { container } = render(<MomentLayer state={state} content={describeGenericMoment(state, key)} onDismiss={vi.fn()} />);
    expect(container.querySelectorAll(".bow-champion")).toHaveLength(1);
    expect(container).toHaveTextContent("si inchinano all’Ordine delle Onde.");
    expect(container).not.toHaveTextContent("Serra");
  });
});
