import { fireEvent, render, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { getChroniclesLegendaryIds } from "../../content/secretLegendaries";
import { addAdminMembers } from "../../game/adminFlow";
import { createChroniclesVictoryChallenge, playChroniclesHand } from "../../game/chroniclesFlow";
import { createInitialState } from "../../game/initialState";
import { nextRandom } from "../../game/random";
import { getEligibleSchoolContacts, simulateTournament } from "../../game/tournamentSimulation";
import type { GameState } from "../../game/types";
import { TournamentsView } from "./TournamentsView";

function doubleWinner(sameAthlete: boolean, exhausted = false) {
  const state = addAdminMembers(createInitialState(1000, "Manager"), 6);
  state.tournaments.chronicles = { unlocked: true, keys: 0 };
  for (const contact of state.contacts) contact.forms = ["form-1"];
  if (exhausted) {
    for (const id of getChroniclesLegendaryIds()) state.network.secretLegendaries[id].status = "enrolled";
  }
  const { result } = simulateTournament(state, "chronicles", 1, 2000, getEligibleSchoolContacts(state));
  const owned = result.participants.filter((person) => person.ownedContactId);
  const promote = (ranking: string[], id: string) => [id, ...ranking.filter((other) => other !== id)];
  result.arenaRanking = promote(result.arenaRanking, owned[0].id);
  result.styleRanking = promote(result.styleRanking, owned[Number(!sameAthlete)].id);
  result.chroniclesDuels = [];
  state.tournaments.results = [result];
  return createChroniclesVictoryChallenge(state, result, 2000);
}

function play(state: GameState, win: boolean) {
  const opponent = Math.floor(nextRandom(state.randomSeed)[0] * 3);
  const choice = (["rock", "paper", "scissors"] as const)[(opponent + (win ? 1 : 2)) % 3];
  return playChroniclesHand(state, choice, 3000);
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
    expect(view.getByText(/Sfida persa 0–2/)).toBeVisible();
    expect(view.queryByRole("button", { name: "Gioca Carta" })).not.toBeInTheDocument();
    fireEvent.click(view.getByRole("button", { name: "Rivincita con Debora Girelli" }));
    expect(view.getByText(/Sfida 2 di 2/)).toBeVisible();
    const partial = play(lost, true);
    rerender(<TournamentsView state={partial} />);
    fireEvent.click(view.getByRole("tab", { name: "Risultati" }));
    fireEvent.click(view.getByRole("button", { name: "Riprendi la sfida con Debora Girelli" }));
    expect(view.getByLabelText("Punteggio: tu 1, Debora 0")).toBeVisible();

    rerender(<TournamentsView state={play(partial, true)} />);
    expect(view.getByText(/Sfida vinta 2–0/)).toBeVisible();
    expect(view.getByText(/Debora Girelli entra nella scuola · \+500 Fama/)).toBeVisible();
    expect(view.getAllByText(/Ultima mano/)).toHaveLength(2);
    expect(view.getByRole("button", { name: "Torna alla squadra" })).toBeVisible();
  });

  it("names the double winner without offering a duel if all Legendaries have joined", () => {
    const state = doubleWinner(true, true);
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
