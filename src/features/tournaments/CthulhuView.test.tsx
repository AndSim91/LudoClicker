import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { getChallengers, scoreTeam } from "../../game/cthulhu";
import { completeChallenge, createChallengeGame } from "../../game/testing/finale";
import { TournamentsView } from "./TournamentsView";
import { getOmen, previousTeam } from "./cthulhuPresentation";

afterEach(cleanup);

it("keeps the threshold inside a band and never fills the gradient", () => {
  expect(getOmen(166666)).toEqual(getOmen(166667));
  expect(getOmen(70000).position).toBeLessThan(getOmen(110000).position);
  expect(getOmen(1_000_000).position).toBeLessThan(100);
});

it("hides the secret tab until both objectives are met", () => {
  const state = createChallengeGame();
  state.network.schoolCount = 6;
  render(<TournamentsView state={state} focusCthulhu />);
  expect(screen.queryByText("Cthulhu")).toBeNull();
});

it("shows whole Arena and Stile values and rounds the team totals only after summing", () => {
  const state = createChallengeGame(16_006, 16_002);
  render(<TournamentsView state={state} focusCthulhu />);
  const rows = within(screen.getByRole("region", { name: "Atleti disponibili" })).getAllByRole("checkbox");
  expect(within(rows[0].closest("label")!).getByText("17.607")).toBeVisible();
  expect(within(rows[0].closest("label")!).getByText("17.602")).toBeVisible();

  rows.slice(0, 2).forEach((row) => fireEvent.click(row));
  const team = within(screen.getByRole("region", { name: "Squadra selezionata" }));
  expect(team.getByText("35.213")).toBeVisible();
  expect(team.getByText("35.204")).toBeVisible();
});

it("selects the same six on both fronts, lets the player replace one and shows the cost", () => {
  const state = createChallengeGame(16000, 100);
  const challenge = vi.fn();
  render(<TournamentsView state={state} focusCthulhu onChallengeCthulhu={challenge} />);
  const roster = within(screen.getByRole("region", { name: "Atleti disponibili" }));
  const rows = roster.getAllByRole("checkbox");
  expect(screen.getByRole("button", { name: "Sfida Cthulhu · 666 €" })).toBeDisabled();
  rows.slice(0, 6).forEach((row) => fireEvent.click(row));
  expect(rows[6]).toBeDisabled();
  expect(screen.getAllByText("?????")).toHaveLength(2);
  expect(document.querySelectorAll(".abyss-current i")).toHaveLength(2);
  expect(document.querySelector(".pier-lobby")).not.toHaveTextContent(/999\.?999|Superato|Da superare|Pareggio/);
  expect(document.querySelector(".pier-lobby [data-passed]")).toBeNull();
  fireEvent.click(screen.getAllByRole("button", { name: /Rimuovi/ })[0]);
  fireEvent.click(rows[6]);
  fireEvent.click(screen.getByRole("button", { name: "Sfida Cthulhu · 666 €" }));
  const ids = getChallengers(state).sort((a,b) => b.arena - a.arena || a.name.localeCompare(b.name, "it", { sensitivity: "base" })).slice(1,7).map(a => a.id);
  expect(challenge).toHaveBeenCalledWith(ids);
  expect(Array.from(document.querySelectorAll(".pier-gate [data-athlete]"), el => el.getAttribute("data-athlete"))).toEqual(ids);
});

it("keeps independent lineups when switching between Cthulhu and Chronicles", () => {
  const state = createChallengeGame();
  state.tournaments.chronicles = { unlocked: true, keys: 1 };
  render(<TournamentsView state={state} focusCthulhu />);
  const roster = within(screen.getByRole("region", { name: "Atleti disponibili" }));
  roster.getAllByRole("checkbox").slice(0, 6).forEach((row) => fireEvent.click(row));
  fireEvent.click(screen.getByRole("tab", { name: "Chronicles" }));
  expect(screen.getByText("0 / 6")).toBeVisible();
  fireEvent.click(screen.getAllByRole("checkbox")[0]);
  fireEvent.click(screen.getByRole("tab", { name: "Cthulhu" }));
  expect(screen.getAllByRole("button", { name: /^Rimuovi / })).toHaveLength(6);
  fireEvent.click(screen.getByRole("tab", { name: "Chronicles" }));
  expect(screen.getByText("1 / 6")).toBeVisible();
});

it("opens the report after a battle, then previews and undoes a swap during the wait", () => {
  const now = Date.now();
  const state = createChallengeGame(16_003, 100, now);
  const people = state.contacts.filter((person) => person.status === "enrolled");
  Object.assign(people[6], { firstName: "Gaia", lastName: "Cambio", arenaBase: 16_005, styleBase: 99 });
  const ids = people.slice(0, 6).map(({ id }) => id).reverse();
  const challenge = vi.fn();
  const { rerender } = render(<TournamentsView state={state} focusCthulhu onChallengeCthulhu={challenge} />);
  const roster = () => within(screen.getByRole("region", { name: "Atleti disponibili" }));
  const button = (name: string) => screen.getByRole("button", { name });
  const click = (name: string) => fireEvent.click(button(name));
  fireEvent.click(roster().getByRole("button", { name: "Ordina per Stile" }));
  for (const id of ids) {
    const athlete = getChallengers(state).find(a => a.id === id)!;
    fireEvent.click(roster().getByText(athlete.name));
  }
  click("Sfida Cthulhu · 666 €");
  expect(challenge).toHaveBeenCalledWith(ids);
  const lost = completeChallenge(state, ids, now);
  expect(lost.finale!.cthulhu!.last.teamIds).toEqual(ids);
  rerender(<TournamentsView state={lost} focusCthulhu onChallengeCthulhu={challenge} />);
  expect(screen.getByText("Il ruggito di Cthulhu")).toBeVisible();
  const report = screen.getByRole("region", { name: "Resoconto della sfida" });
  expect(within(report).getByText("Spade distrutte")).toBeVisible();
  expect(within(report).getByText(String(lost.finale!.cthulhu!.last.broken))).toBeVisible();
  click("Prepara la rivincita");
  expect(button("Riprova tra 6 mesi")).toBeDisabled();
  fireEvent.click(screen.getAllByRole("button", { name: /^Cambia / })[0]);
  const options = roster().getAllByRole("checkbox");
  expect(options).toHaveLength(2);
  const candidate = roster().getByText("Gaia Cambio").closest("label")!;
  // 105619,8 → 105622. Arrotondando gli atleti prima della somma si otterrebbe invece +3.
  expect(within(candidate).getByText("+2")).toBeVisible();
  fireEvent.click(candidate);
  const team = within(screen.getByRole("region", { name: "Squadra selezionata" }));
  expect(team.getByText("+2")).toBeVisible();
  click("Richiama ultima squadra");
  expect(team.getAllByText("±0")).toHaveLength(2);
  expect(challenge).toHaveBeenCalledTimes(1);
});

it.each([[true, false], [false, true], [false, false]])("keeps discipline outcomes secret after defeat (%s, %s)", (arena, style) => {
  const state = createChallengeGame();
  const team = getChallengers(state).slice(0, 6).map((person) => person.name);
  const last = { team, won: false, broken: 12, arena: 12345, style: 56789, fronts: { arena, style } };
  state.finale = { completato: false, cthulhu: { last, wins: 0, attempts: 1, retryAtMonth: 0 } };
  render(<TournamentsView state={state} focusCthulhu />);
  const report = screen.getByRole("region", { name: "Resoconto della sfida" });
  expect(report).toHaveTextContent("6 su 6");
  expect(report).not.toHaveTextContent(/Arena|Stile|Vinta|Persa|12\.?345|56\.?789/);
  expect(report.querySelector("[data-front]")).toBeNull();
});

it("restores eligible IDs, skips ambiguous legacy names and never invents old discipline outcomes", () => {
  const state = createChallengeGame();
  const athletes = getChallengers(state);
  const six = athletes.slice(0, 6);
  const last = { ...scoreTeam(six), team: six.map(({ name }) => name), won: false, broken: 0 };
  const teamIds = six.map(({ id }) => id);
  const namesakes = athletes.map((person, i) => ({ ...person, name: i === 6 ? six[0].name : person.name }));
  expect(previousTeam(namesakes, last)).not.toContain(six[0].id);
  expect(previousTeam(namesakes.slice(1), { ...last, teamIds })).toEqual(teamIds.slice(1));
  state.finale = { completato: false, cthulhu: { last, wins: 0, attempts: 1, retryAtMonth: 0 } };
  render(<TournamentsView state={state} focusCthulhu />);
  expect(screen.getByText("Sconfitta")).toBeVisible();
  expect(screen.queryByText(/^(Vinta|Persa)$/)).toBeNull();
  expect(screen.getByText("Nessuna spada distrutta")).toBeVisible();
});
