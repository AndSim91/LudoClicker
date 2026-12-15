import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { addAdminMembers } from "../../game/adminFlow";
import { SUPERBA_EDITIONS } from "../../content/superbaEditions";
import { createInitialState } from "../../game/engine";
import { organizeReptile } from "../../game/reptilePreparation";
import { simulateReptileTournament } from "../../game/reptileSimulation";
import { ReptileDayLayer } from "./ReptileDayLayer";
import { homeResults, swissStandings } from "./reptileDay";

function edition(people = 12) {
  const state = addAdminMembers(createInitialState(1000, "Manager"), people);
  state.school.euros = 20_000;
  state.tournaments.reptile = { ...state.tournaments.reptile, unlocked: true, fameXp: 500 };
  state.contacts.forEach((contact) => {
    contact.forms = ["form-1"];
    contact.arenaBase = contact.styleBase = 20;
  });
  const active = organizeReptile(state, 1000);
  for (const bar of Object.values(active.tournaments.reptile.activeEdition!.bars)) {
    bar.progress = bar.required;
    bar.completedAfterMs = 1000;
  }
  return simulateReptileTournament(active, 2000)!.result;
}

function openDay(result = edition()) {
  const close = vi.fn();
  render(<ReptileDayLayer result={result} city="Genova" onClose={close} />);
  return { close, result };
}

const click = (name: string) => fireEvent.click(screen.getByRole("button", { name }));

beforeEach(() => {
  vi.useFakeTimers();
  // jsdom does not implement the modal methods.
  Object.defineProperties(HTMLDialogElement.prototype, {
    showModal: { configurable: true, value(this: HTMLDialogElement) { this.open = true; } },
    close: { configurable: true, value(this: HTMLDialogElement) { this.open = false; } },
  });
});

afterEach(() => {
  cleanup();
  Reflect.deleteProperty(HTMLDialogElement.prototype, "showModal");
  Reflect.deleteProperty(HTMLDialogElement.prototype, "close");
  vi.useRealTimers();
});

it("calcola la classifica su tutte le coppie, senza conoscere i turni successivi", () => {
  const result = edition();
  const teams = new Map(result.teams.map((team) => [team.id, team]));
  const first = swissStandings(result, teams, 1);
  expect(first).toHaveLength(32);
  expect(first.every(({ wins, losses }) => wins + losses === 1)).toBe(true);
  expect(swissStandings({ ...result, standings: [], matches: result.matches.filter((m) => m.round === 1) }, teams, 1)).toEqual(first);
  expect(swissStandings({ ...result, swissRounds: result.swissRounds + 1 }, teams, result.swissRounds)).toEqual(result.standings);
  openDay(result);
  click("Gironi");
  click("Solo casa");
  const rows = within(screen.getByRole("list")).getAllByRole("listitem");
  const ranks = first.filter((entry) => teams.get(entry.teamId)?.home).map((entry) => entry.rank);
  expect(rows.map((li) => Number(li.getAttribute("value")))).toEqual(ranks);
  expect(ranks.some((rank) => rank > 16)).toBe(true);
  click("Avanti");
  expect(screen.getByRole("button", { name: "Solo casa" })).toHaveAttribute("aria-pressed", "true");
  expect(screen.getAllByRole("listitem")).toHaveLength(ranks.length);
});

it("mette in pausa, avanza e torna indietro senza anticipare il podio", () => {
  const { close } = openDay();
  act(() => vi.advanceTimersByTime(4700));
  expect(screen.getByText("Gironi · turno 1 di 5")).toBeVisible();
  click("Pausa");
  act(() => vi.advanceTimersByTime(10_000));
  expect(screen.getByText("Gironi · turno 1 di 5")).toBeVisible();
  click("Finali");
  expect(screen.getByText("Ottavi di finale")).toBeVisible();
  expect(screen.getAllByRole("listitem")).toHaveLength(8);
  expect(screen.queryByRole("table", { name: "Il percorso delle finaliste" })).toBeNull();
  expect(screen.queryByText("Dopo l’affitto")).toBeNull();
  click("Avanti");
  expect(screen.getAllByRole("listitem")).toHaveLength(4);
  click("Indietro");
  expect(screen.getAllByRole("listitem")).toHaveLength(8);
  click("Salta");
  expect(screen.getByText("Saldo di base")).toBeVisible();
  click("Indietro");
  expect(screen.getByRole("heading", { name: "Finale" })).toBeVisible();
  expect(screen.getByRole("table", { name: "Il percorso delle finaliste" })).toBeVisible();
  click("Indietro");
  expect(screen.getByRole("heading", { name: "Finale per il bronzo" })).toBeVisible();
  click("Podio");
  click("Rivedi dall’inizio");
  expect(screen.getByText("Palazzetto di Genova")).toBeVisible();
  expect(close).not.toHaveBeenCalled();
  click("Salta");
  click("Torna al gioco");
  expect(close).toHaveBeenCalledOnce();
});

it("mostra i premi individuali e il saldo effettivo anche con una vittoria di casa", () => {
  const result = edition();
  result.teams.forEach((team) => { team.home = result.podiumTeamIds.includes(team.id); });
  expect(homeResults(result).map(({ bonus }) => bonus)).toEqual([5, 4, 3, 2]);
  result.economy.gadgetEarned = 13750;
  openDay(result);
  click("Podio");
  expect(screen.getByText("La tua scuola vince il torneo!")).toBeVisible();
  expect(screen.getByText(/\+5 Arena e \+5 Stile a entrambi/)).toBeVisible();
  expect(screen.getByText("Dopo l’affitto").nextElementSibling).toHaveTextContent("+3.750 €");
});

it("chiude con Esc anche se la scuola ospita soltanto", () => {
  const result = edition();
  result.teams.forEach((team) => { team.home = false; });
  const { close } = openDay(result);
  const dialog = screen.getByRole("dialog");
  fireEvent(dialog, new Event("cancel", { cancelable: true }));
  expect(screen.getByText(/senza schierare coppie/)).toBeVisible();
  fireEvent(dialog, new Event("cancel", { cancelable: true }));
  expect(close).toHaveBeenCalledOnce();
});

it.each([
  [0, true, "Mosaico 2025"],
  [1, true, "Vetrata 2026"],
  [1, false, undefined],
  [2, true, undefined],
] as const)("sul podio dell'edizione %i, vittoria di casa %s, annuncia solo i nuovi loghi", (index, home, unlock) => {
  const result = edition();
  result.superba = true;
  result.teams.find((team) => team.id === result.podiumTeamIds[0])!.home = home;
  const played = SUPERBA_EDITIONS[index];
  render(<ReptileDayLayer result={result} superba={played} city="Genova" onClose={vi.fn()} />);
  expect(screen.queryByText(/Nuovo logo sbloccato/)).toBeNull();
  click("Podio");
  expect(screen.getByText(`Torneo della Superba ${played.year}`)).toBeVisible();
  if (unlock) expect(screen.getByText(/Nuovo logo sbloccato/)).toHaveTextContent(unlock);
  else expect(screen.queryByText(/Nuovo logo sbloccato/)).toBeNull();
});
