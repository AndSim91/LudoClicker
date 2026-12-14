import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { createChallengeGame } from "../../game/testing/finale";
import { TournamentsView } from "./TournamentsView";
import { getOmen } from "./cthulhuPresentation";

afterEach(cleanup);

it("keeps the threshold inside a band and never fills the gradient", () => {
  expect(getOmen(99998)).toEqual(getOmen(100000));
  expect(getOmen(70000).position).toBeLessThan(getOmen(110000).position);
  expect(getOmen(1_000_000).position).toBeLessThan(100);
});

it("hides the secret tab until both objectives are met", () => {
  const state = createChallengeGame();
  state.network.schoolCount = 9;
  render(<TournamentsView state={state} focusCthulhu />);
  expect(screen.queryByText("Cthulhu")).toBeNull();
});

it("shows whole Arena and Stile values and rounds the team totals only after summing", () => {
  const state = createChallengeGame(16_006, 16_002);
  render(<TournamentsView state={state} focusCthulhu />);
  const rows = within(screen.getByRole("region", { name: "Atleti disponibili" })).getAllByRole("button");
  expect(within(rows[0]).getByText("17.607")).toBeVisible();
  expect(within(rows[0]).getByText("17.602")).toBeVisible();

  rows.slice(0, 2).forEach((row) => fireEvent.click(row));
  const team = within(screen.getByRole("region", { name: "Squadra" }));
  expect(team.getByText("35.213")).toBeVisible();
  expect(team.getByText("35.204")).toBeVisible();
});

it("selects the same six on both fronts, lets the player replace one and shows the cost", () => {
  const state = createChallengeGame(16000, 100);
  const challenge = vi.fn();
  render(<TournamentsView state={state} focusCthulhu onChallengeCthulhu={challenge} />);
  const roster = within(screen.getByRole("region", { name: "Atleti disponibili" }));
  const rows = roster.getAllByRole("button");
  expect(screen.getByRole("button", { name: "Seleziona 6 atleti" })).toBeDisabled();
  rows.slice(0, 6).forEach((row) => fireEvent.click(row));
  expect(rows[6]).toBeDisabled();
  expect(screen.getAllByText("?????")).toHaveLength(2);
  expect(document.querySelectorAll(".abyss-current i")).toHaveLength(2);
  expect(document.querySelector(".abyss")?.outerHTML).not.toMatch(/99\.?999|Superato|Da superare|Pareggio|data-passed/);
  fireEvent.click(screen.getAllByRole("button", { name: /Rimuovi/ })[0]);
  fireEvent.click(rows[6]);
  fireEvent.click(screen.getByRole("button", { name: "Sfida Cthulhu · 666 €" }));
  expect(challenge).toHaveBeenCalledWith(state.contacts.filter((a) => a.status === "enrolled").slice(1, 7).map((a) => a.id));
});

it("keeps independent lineups when switching between Cthulhu and Chronicles", () => {
  const state = createChallengeGame();
  state.tournaments.chronicles = { unlocked: true, keys: 1 };
  render(<TournamentsView state={state} focusCthulhu />);
  const roster = within(screen.getByRole("region", { name: "Atleti disponibili" }));
  roster.getAllByRole("button").slice(0, 6).forEach((row) => fireEvent.click(row));
  fireEvent.click(screen.getByRole("tab", { name: "Chronicles" }));
  expect(screen.getByText("0 / 6")).toBeVisible();
  fireEvent.click(screen.getAllByRole("checkbox")[0]);
  fireEvent.click(screen.getByRole("tab", { name: "Cthulhu" }));
  expect(screen.getAllByRole("button", { name: /^Rimuovi / })).toHaveLength(6);
  fireEvent.click(screen.getByRole("tab", { name: "Chronicles" }));
  expect(screen.getByText("1 / 6")).toBeVisible();
});
