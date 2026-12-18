import { act, cleanup, fireEvent, render, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getChroniclesLegendaryIds } from "../../content/secretLegendaries";
import { addAdminMembers } from "../../game/adminFlow";
import { createChroniclesVictoryChallenge, playChroniclesHand } from "../../game/chroniclesFlow";
import { createInitialState } from "../../game/initialState";
import { nextRandom } from "../../game/random";
import { getEligibleSchoolContacts, simulateTournament } from "../../game/tournamentSimulation";
import type { GameState, SecretLegendaryId } from "../../game/types";
import { TournamentsView } from "./TournamentsView";
import { CHOICE_LABELS } from "./chroniclesPresentation";

function doubleWinner(sameAthlete: boolean, enrolled: readonly SecretLegendaryId[] = []) {
  const state = addAdminMembers(createInitialState(1000, "Manager"), 6);
  state.tournaments.chronicles = { unlocked: true, keys: 0 };
  for (const contact of state.contacts) contact.forms = ["form-1"];
  for (const id of enrolled) state.network.secretLegendaries[id].status = "enrolled";
  const { result } = simulateTournament(state, "chronicles", 1, 2000, getEligibleSchoolContacts(state));
  const owned = result.participants.filter((person) => person.ownedContactId);
  const promote = (ranking: string[], id: string) => [id, ...ranking.filter((other) => other !== id)];
  result.arenaRanking = promote(result.arenaRanking, owned[0].id);
  result.styleRanking = promote(result.styleRanking, owned[Number(!sameAthlete)].id);
  result.chroniclesDuels = [];
  state.tournaments.results = [result];
  return createChroniclesVictoryChallenge(state, result, 2000);
}

function choiceFor(state: GameState, offset: number) {
  const opponent = Math.floor(nextRandom(state.randomSeed)[0] * 3);
  return (["rock", "paper", "scissors"] as const)[(opponent + offset) % 3];
}

function play(state: GameState, win: boolean) {
  return playChroniclesHand(state, choiceFor(state, win ? 1 : 2), 3000);
}

describe("Chronicles recap", () => {
  it("shows a school double, waits for an explicit rematch and preserves the last hand on recruitment", () => {
    const initial = doubleWinner(false);
    const { container, rerender } = render(<TournamentsView state={initial} />);
    const view = within(container);
    fireEvent.click(view.getByRole("tab", { name: "Open" }));
    expect(view.getByRole("heading", { name: "Doppietta della scuola" })).toBeVisible();
    expect(view.getByText("2 sfide disponibili")).toBeVisible();
    expect(container.querySelector(".group-table tr.is-owned")).not.toBeNull();
    fireEvent.click(view.getByRole("button", { name: "Sfida Debora Girelli" }));
    expect(view.getByText(/Sfida 1 di 2/)).toBeVisible();

    const lost = play(play(initial, false), false);
    rerender(<TournamentsView state={lost} />);
    const arena = container.querySelector<HTMLElement>('.chronicles-recap [data-discipline="arena"]')!;
    const style = container.querySelector<HTMLElement>('.chronicles-recap [data-discipline="style"]')!;
    expect(within(arena).getByText(/Sfida persa 0–2/)).toBeVisible();
    expect(within(style).getByText("Rivincita")).toBeVisible();
    expect(view.queryByRole("button", { name: "Gioca Carta" })).not.toBeInTheDocument();
    fireEvent.click(view.getByRole("button", { name: "Rivincita con Debora Girelli" }));
    expect(view.getByText(/Sfida 2 di 2/)).toBeVisible();
    const partial = play(lost, true);
    rerender(<TournamentsView state={partial} />);
    fireEvent.click(view.getByRole("tab", { name: "Risultati" }));
    expect(view.getByText("Punteggio · 1–0")).toBeVisible();
    fireEvent.click(view.getByRole("button", { name: "Riprendi la sfida con Debora Girelli" }));
    expect(view.getByLabelText("Punteggio: tu 1, Debora 0")).toBeVisible();
    expect(view.getByText("Mano vinta")).toBeVisible();

    rerender(<TournamentsView state={play(partial, true)} />);
    expect(view.getByText(/Sfida vinta 2–0/)).toBeVisible();
    expect(view.getByText(/Debora Girelli entra nella scuola · \+500 Fama/)).toBeVisible();
    expect(view.getAllByText(/Ultima mano/)).toHaveLength(2);
    expect(view.getByRole("button", { name: "Torna alla squadra" })).toBeVisible();
  });

  it("offers Tonelli for Stile after a 2–1 Arena win over Rocchitelli", () => {
    const initial = doubleWinner(false, ["debora-girelli", "andrea-pini"]);
    const won = play(play(play(initial, true), false), true);
    const { container } = render(<TournamentsView state={won} />);
    const view = within(container);
    fireEvent.click(view.getByRole("tab", { name: "Open" }));
    expect(view.getByText("Sfida vinta 2–1")).toBeVisible();
    expect(view.getByText(/Antonio Rocchitelli entra nella scuola/)).toBeVisible();
    expect(view.getByText("Prossima sfida")).toBeVisible();
    expect(view.queryByText(/Rivincita/)).toBeNull();
    fireEvent.click(view.getByRole("button", { name: "Sfida Ugo Cesare Tonelli" }));
    expect(view.getByText("Sfida 2 di 2 · Titolo di Stile")).toBeVisible();
    expect(view.getByLabelText("Punteggio: tu 0, Ugo Cesare 0")).toBeVisible();
  });

  it("names the double winner without offering a duel if all Legendaries have joined", () => {
    const state = doubleWinner(true, getChroniclesLegendaryIds());
    const { container } = render(<TournamentsView state={state} />);
    const view = within(container);
    fireEvent.click(view.getByRole("tab", { name: "Risultati" }));
    expect(view.getByRole("heading", { name: /^Doppietta di / })).toBeVisible();
    expect(view.getByText("Nessun altro Leggendario disponibile")).toBeVisible();
    expect(view.queryByRole("button", { name: /^Sfida / })).not.toBeInTheDocument();
    fireEvent.click(view.getByRole("button", { name: "Torna alla squadra" }));
    expect(view.getByText(/non ci sono altri Leggendari/)).toBeVisible();
  });
});

describe("Chronicles hand animation", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    Object.defineProperties(HTMLDialogElement.prototype, {
      showModal: { configurable: true, value(this: HTMLDialogElement) { this.open = true; } },
      close: { configurable: true, value(this: HTMLDialogElement) { this.open = false; } },
    });
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    Reflect.deleteProperty(HTMLDialogElement.prototype, "showModal");
    Reflect.deleteProperty(HTMLDialogElement.prototype, "close");
    document.documentElement.classList.remove("reduce-motion");
  });

  function start(initial: GameState) {
    let state = initial;
    const dispatch = vi.fn();
    const { container, rerender } = render(<TournamentsView state={state} onPlayChroniclesHand={dispatch} />);
    const view = within(container);
    const click = (name: string) => fireEvent.click(view.getByRole("button", { name }));
    fireEvent.click(view.getByRole("tab", { name: "Open" }));
    click(state.tournaments.chronicles.activeChallenge?.hands.length
      ? "Riprendi la sfida con Debora Girelli" : "Sfida Debora Girelli");
    function move(offset: number) {
      const choice = choiceFor(state, offset);
      click(`Gioca ${CHOICE_LABELS[choice]}`);
      expect(dispatch).toHaveBeenLastCalledWith(choice);
      state = playChroniclesHand(state, choice, 3000);
      rerender(<TournamentsView state={state} onPlayChroniclesHand={dispatch} />);
    }
    return { view, click, dispatch, move, page: within(document.body) };
  }

  it("plays a draw once and skips or replays it without dispatching another move", () => {
    const { click, dispatch, move, page } = start(doubleWinner(false));
    move(0);
    expect(page.getByRole("dialog")).toHaveAccessibleName(/Pareggio/);
    expect(page.getByRole("dialog").querySelector(".clash-after")).toHaveTextContent("0 – 0");
    expect(page.getByRole("dialog").querySelector(".clash-award, .clash-earned")).toBeNull();
    click("Gioca Carta");
    fireEvent.click(page.getByRole("button", { name: "Salta" }));
    click("Rivedi la mano di Arena");
    expect(page.getByRole("dialog")).toHaveAccessibleName(/Pareggio/);
    act(() => vi.advanceTimersByTime(2600));
    expect(page.queryByRole("dialog")).toBeNull();
    expect(dispatch).toHaveBeenCalledTimes(1);
  });

  it("lights the player's second diamond from 1–1 and replays the same point", () => {
    const { click, dispatch, move, page } = start(play(play(doubleWinner(false), true), false));
    move(1);
    function checkPoint() {
      const dialog = page.getByRole("dialog", { name: /Sfida vinta/ });
      expect(dialog).toHaveTextContent("MANO DECISIVA");
      expect(dialog.querySelector(".clash-before")).toHaveTextContent("1 – 1");
      expect(dialog.querySelector(".clash-after")).toHaveTextContent("2 – 1");
      expect(dialog.querySelectorAll(".clash-lit")).toHaveLength(2);
      expect(dialog.querySelector('[data-side="player"] .clash-earned')).not.toBeNull();
      expect(dialog.querySelector(".genoa-sky .genoa-stars")).not.toBeNull();
      expect(dialog.querySelector(".genoa-beam, .genoa-ferry")).toBeNull();
    }
    checkPoint();
    fireEvent.click(page.getByRole("button", { name: "Salta" }));
    click("Rivedi la mano di Arena");
    checkPoint();
    expect(dispatch).toHaveBeenCalledTimes(1);
  });

  it("keeps the deciding hand on screen before the rematch and replays the saved result", () => {
    const { click, dispatch, move, page, view } = start(play(doubleWinner(false), false));
    expect(page.queryByRole("dialog")).toBeNull();
    move(2);
    expect(page.getByRole("dialog")).toHaveAccessibleName(/Sfida persa/);
    expect(view.queryByText("Rivincita")).toBeNull();
    act(() => vi.advanceTimersByTime(2600));
    expect(view.getByText("Rivincita")).toBeVisible();
    click("Rivedi la mano di Arena");
    const dialog = page.getByRole("dialog");
    expect(dialog).toHaveTextContent("PRIMO A 2");
    expect(dialog.querySelector(".clash-before")).toHaveTextContent("0 – 1");
    expect(dialog.querySelector(".clash-after")).toHaveTextContent("0 – 2");
    expect(dialog.querySelector('[data-side="legendary"] .clash-earned')).not.toBeNull();
    fireEvent(page.getByRole("dialog"), new Event("cancel", { cancelable: true }));
    expect(page.queryByRole("dialog")).toBeNull();
    expect(dispatch).toHaveBeenCalledTimes(1);
  });

  it("goes straight to the score with reduced motion", () => {
    document.documentElement.classList.add("reduce-motion");
    const { move, page, view } = start(doubleWinner(false));
    move(1);
    expect(page.queryByRole("dialog")).toBeNull();
    expect(view.getByLabelText("Punteggio: tu 1, Debora 0")).toBeVisible();
  });
});
