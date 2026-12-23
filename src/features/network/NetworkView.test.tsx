import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { createInitialState } from "../../game/engine";
import { createFinaleGame } from "../../game/testing/finale";
import type { GameState } from "../../game/types";
import { formatStat } from "../../shared/formatters";
import { NetworkView } from "./NetworkView";

afterEach(() => cleanup());

function openDetails() {
  fireEvent.click(screen.getByRole("button", { name: /Reputazione da spendere/ }));
}

function career() {
  return within(screen.getByRole("region", { name: "Progressi di carriera" }));
}

const ready = (): GameState => {
  const initial = createInitialState(1_000);
  // Only the Accademico title, worth one point.
  return {
    ...initial,
    school: { ...initial.school, fame: 0 },
    tournaments: { ...initial.tournaments, academyTitlesCurrentSchool: 1 },
  };
};

it("tracks stars and secrets and only reveals the last opponent when ready", () => {
  const state = ready();
  const onOpenCthulhu = vi.fn();
  const view = (current: GameState) =>
    <NetworkView state={current} onFoundSchool={vi.fn()} onOpenCthulhu={onOpenCthulhu} />;
  const { rerender } = render(view(state));
  expect(screen.queryByRole("region", { name: "Progressi di carriera" })).toBeNull();
  expect(screen.getByRole("button", { name: /Costellazione 1\/25/ })).toBeVisible();
  fireEvent.click(screen.getByRole("button", { name: /Costellazione/ }));
  expect(career().getByText("1/25")).toBeVisible();
  expect(career().getByText(/Coordinamento multi-sede e Il tempo è denaro\./)).toBeVisible();
  expect(screen.getByText(/Lucca Comics & Games/)).toBeVisible();
  expect(screen.queryByText(/Cthulhu/)).toBeNull();
  rerender(view({ ...state, network: { ...state.network, schoolCount: 2 } }));
  expect(career().getByText(/Il tempo è denaro \(livello 3\) e Lettere di raccomandazione/)).toBeVisible();
  rerender(view({ ...state, network: { ...state.network, schoolCount: 2 },
    upgrades: { ...state.upgrades, "time-is-money": 3 } }));
  expect(career().queryByText(/Il tempo è denaro/)).toBeNull();
  rerender(view({ ...state, network: { ...state.network, schoolCount: 3 } }));
  expect(career().getByText(/Il tempo è denaro \(livello 4\) e Circuito del Network/)).toBeVisible();
  rerender(view(createFinaleGame(6)));
  expect(career().getByText("21/25")).toBeVisible();
  expect(career().getByText(/Fondazioni 6\/7 · La prossima fondazione accende 4 stelle/)).toBeVisible();
  expect(screen.queryByText(/Cthulhu/)).toBeNull();
  rerender(view({ ...state, network: { ...state.network, schoolCount: 8 } }));
  expect(screen.getByText(/Gran Consiglio/)).toBeVisible();
  expect(career().getByText(/Simbolo completo. Scopri i Leggendari Segreti/)).toBeVisible();
  expect(screen.queryByText(/Cthulhu/)).toBeNull();
  rerender(view(createFinaleGame(7)));
  expect(career().getByText(/25\/25/)).toBeVisible();
  expect(career().getByText(/24\/24/)).toBeVisible();
  fireEvent.click(screen.getByRole("button", { name: /Sfida Cthulhu nei Tornei/ }));
  expect(onOpenCthulhu).toHaveBeenCalledOnce();
});

it("separates saved points from new ones and only includes the national bonus after a win", () => {
  const base = ready();
  const state = { ...base, school: { ...base.school, fame: 960 } };
  const { rerender } = render(<NetworkView state={state} onFoundSchool={vi.fn()} />);
  openDetails();
  expect(screen.getByText("Reputazione non spesa").nextElementSibling).toHaveTextContent(/^0$/);
  expect(screen.getByText("Nuovi punti alla fondazione").nextElementSibling).toHaveTextContent(/^\+1$/);
  expect(screen.getByText("Totale da spendere").nextElementSibling).toHaveTextContent(/^1$/);
  expect(screen.getByText(/vinci il Nazionale in Arena o Stile/).closest("li")).toHaveTextContent("+2 possibili");

  const won = {
    ...state,
    network: { ...state.network, reputation: 4 },
    tournaments: { ...state.tournaments, nationalTitlesCurrentSchool: 2 },
  };
  rerender(<NetworkView state={won} onFoundSchool={vi.fn()} />);
  expect(screen.getByText("Reputazione non spesa").nextElementSibling).toHaveTextContent(/^4$/);
  expect(screen.getByText("Nuovi punti alla fondazione").nextElementSibling).toHaveTextContent(/^\+3$/);
  expect(screen.getByText("Totale da spendere").nextElementSibling).toHaveTextContent(/^7$/);
  expect(screen.getByText(/Bonus incluso/).closest("li")).toHaveTextContent(/\+2$/);
  fireEvent.click(screen.getByRole("button", { name: "Prepara la nuova scuola" }));
  expect(screen.getByText("7 punti da spendere su 7")).toBeVisible();
});

it.each([
  [1_300, 300, "630–657"],
  [4_000, 1_500, "2.325"],
])("mostra la previsione e il minimo garantito con %i follower e %i fedeli", (followers, loyal, expected) => {
  const state = ready();
  state.school.followers = followers;
  state.school.followersAtFoundation = loyal;
  const onFoundSchool = vi.fn();
  render(<NetworkView state={state} onFoundSchool={onFoundSchool} />);
  fireEvent.click(screen.getByRole("button", { name: /Cosa conservi/ }));
  expect(screen.getByText("Già fedeli al Network")).toHaveTextContent(formatStat(loyal));
  expect(screen.getByText("Follower alla prossima apertura")).toHaveTextContent(expected);
  fireEvent.click(screen.getByRole("button", { name: "Prepara la nuova scuola" }));
  expect(screen.getByText(expected)).toBeVisible();
  expect(screen.getByText(/almeno il 33% di quelli acquisiti in questa scuola/)).toBeVisible();
  expect(onFoundSchool).not.toHaveBeenCalled();
});

it("mostra un totale certo se tutti i follower seguono già il Network", () => {
  const state = ready();
  state.school.followers = 250;
  state.school.followersAtFoundation = 250;
  render(<NetworkView state={state} onFoundSchool={vi.fn()} />);
  fireEvent.click(screen.getByRole("button", { name: "Prepara la nuova scuola" }));
  expect(screen.getByText(/già fedeli al Network/)).toHaveTextContent("250 follower su 250");
});

it("explains incomplete details and allows the current city without spending points", () => {
  const state = ready();
  const onFoundSchool = vi.fn();
  render(<NetworkView state={state} onFoundSchool={onFoundSchool} />);
  fireEvent.click(screen.getByRole("button", { name: "Prepara la nuova scuola" }));
  const submit = screen.getByRole("button", { name: "Fonda la scuola" });
  expect(submit).toHaveAccessibleDescription(/Inserisci il nome della scuola/);
  expect(screen.getByLabelText("Città")).toHaveValue(state.school.city);
  fireEvent.change(screen.getByLabelText("Nome della scuola"), { target: { value: "Faro" } });
  expect(submit).toBeEnabled();
  fireEvent.change(screen.getByLabelText("Città"), { target: { value: "  " } });
  expect(submit).toBeDisabled();
  expect(submit).toHaveAccessibleDescription(/Inserisci la città. Puoi usare quella attuale/);
  fireEvent.change(screen.getByLabelText("Città"), { target: { value: state.school.city } });
  expect(submit).toBeEnabled();
  fireEvent.click(submit);
  expect(onFoundSchool).toHaveBeenCalledWith({ name: "Faro", city: state.school.city }, expect.anything());
});

it("founds a new school from one page: name and city, old points white and fixed, new ones as a gold +n", () => {
  const onFoundSchool = vi.fn();
  const onFoundationOpenChange = vi.fn();
  const locked = createInitialState(1_000);
  const { unmount } = render(<NetworkView state={locked} onFoundSchool={onFoundSchool} />);
  expect(screen.getByRole("button", { name: "Prepara la nuova scuola" })).toBeDisabled();
  unmount();

  const base = ready();
  const state = { ...base, school: { ...base.school, fame: 5_000 }, network: { ...base.network, reputationUpgrades: { genetics: 3 } } };
  render(<NetworkView state={state} onFoundSchool={onFoundSchool} onFoundationOpenChange={onFoundationOpenChange} />);
  fireEvent.click(screen.getByRole("button", { name: "Prepara la nuova scuola" }));
  expect(onFoundationOpenChange).toHaveBeenLastCalledWith(true);

  expect(screen.queryByLabelText("Colore")).not.toBeInTheDocument();
  expect(screen.getByLabelText("Nome della scuola")).toHaveAttribute("placeholder", "Es. Ordine delle Onde");
  expect(screen.getByLabelText("Città")).toHaveAccessibleDescription(/Puoi tenere la città attuale/);

  // The 3 points spent in an earlier school show, white, and cannot be taken back.
  expect(screen.getByLabelText("Genetica: 3")).toHaveTextContent(/^3$/);
  expect(screen.getByRole("button", { name: "Togli un punto da Genetica" })).toBeDisabled();
  // One point for the title and one for Fama: each + turns gold, then the others stop.
  fireEvent.click(screen.getByRole("button", { name: "Aggiungi un punto a Genetica" }));
  expect(screen.getByLabelText("Genetica: 4")).toHaveTextContent("3+1");
  expect(screen.getByText("+40%", { selector: ".foundation-now" })).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Aggiungi un punto a Scrittura" }));
  expect(screen.getByRole("button", { name: "Aggiungi un punto a Genetica" })).toBeDisabled();
  fireEvent.click(screen.getByRole("button", { name: "Togli un punto da Genetica" }));
  expect(screen.getByLabelText("Genetica: 3")).toHaveTextContent(/^3$/);
  expect(screen.getByRole("button", { name: "Togli un punto da Genetica" })).toBeDisabled();
  fireEvent.click(screen.getByRole("button", { name: "Aggiungi un punto a Genetica" }));

  expect(screen.getByRole("button", { name: "Fonda la scuola" })).toBeDisabled();
  fireEvent.change(screen.getByLabelText("Nome della scuola"), { target: { value: "Onde di Levante" } });
  fireEvent.change(screen.getByLabelText("Città"), { target: { value: "La Spezia" } });
  fireEvent.click(screen.getByRole("button", { name: "Fonda Onde di Levante" }));
  expect(onFoundSchool).toHaveBeenCalledWith(
    { name: "Onde di Levante", city: "La Spezia" },
    expect.objectContaining({ rent: 0, upgrades: expect.objectContaining({ genetics: 1, writing: 1 }) }),
  );
  expect(onFoundationOpenChange).toHaveBeenLastCalledWith(false);
});

it("previews both enrollment and renewal effects on points already invested", () => {
  const base = ready();
  const state = { ...base, network: { ...base.network, reputationUpgrades: { enrollment: 20 } } };
  render(<NetworkView state={state} onFoundSchool={vi.fn()} />);
  fireEvent.click(screen.getByRole("button", { name: "Prepara la nuova scuola" }));
  fireEvent.click(screen.getByRole("button", { name: "Aggiungi un punto a Iscrizioni e Rinnovi" }));
  expect(screen.getByText(/^\+300% base dopo la prova · −10% rischio/, { selector: ".foundation-was" })).toBeVisible();
  expect(screen.getByText(/^\+315% base dopo la prova · −10,5% rischio/, { selector: ".foundation-now" })).toBeVisible();
});

it("draws the schools left on the map and collapses the older ones", () => {
  const initial = ready();
  const schools = [{ name: "Ordine delle Onde", city: "Genova", fame: 900 }, { name: "Lame del Faro", city: "Trieste" }];
  render(<NetworkView state={{ ...initial, network: { ...initial.network, schools, schoolCount: 12, monthlyRent: 1_450 } }} onFoundSchool={vi.fn()} />);

  expect(screen.getByText("13 sedi")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Archivio, 10 sedi" })).toBeVisible();
  fireEvent.click(screen.getByRole("button", { name: /Lame del Faro/ }));
  expect(screen.getByRole("button", { name: /Scuola 12, Lame del Faro/ })).toHaveAttribute("aria-pressed", "true");
  expect(screen.getByText("Fama non registrata")).toBeVisible();
  fireEvent.click(screen.getByRole("button", { name: /Scuola 1, Ordine delle Onde/ }));
  fireEvent.click(screen.getByRole("button", { name: "Potenziamenti" }));
  expect(screen.getByText("Genova · Sede madre")).toBeVisible();
  expect(screen.getByText("Fama alla partenza 900")).toBeVisible();
  expect(screen.getByText(/^1\.?450,00 €\/mese$/)).toBeInTheDocument();
});

it("shows the Chronicles reward only once the tournament is unlocked", () => {
  const base = ready();
  const { unmount } = render(<NetworkView state={base} onFoundSchool={vi.fn()} />);
  openDetails();
  expect(screen.queryByText("Chronicles of Ludosport")).not.toBeInTheDocument();
  expect(screen.getByText("Champion's Arena").closest("li")).toHaveTextContent("+3 possibili");
  unmount();

  const chronicles = { ...base.tournaments.chronicles, unlocked: true };
  render(<NetworkView state={{ ...base, tournaments: { ...base.tournaments, chronicles } }} onFoundSchool={vi.fn()} />);
  openDetails();
  expect(screen.getByText("Chronicles of Ludosport").closest("li")).toHaveTextContent("+2 possibili");
});

it("shows the fourth Fama point at 30.000 and the next target at 50.000", () => {
  const state = ready();
  state.school.fame = 29_999;
  const { rerender } = render(<NetworkView state={state} onFoundSchool={vi.fn()} />);
  expect(screen.getByText("Fama · 29.999 / 30.000")).toBeVisible();
  expect(screen.getByText(/Ti manca 1 di Fama per il prossimo punto/)).toBeVisible();

  const updated = { ...state, school: { ...state.school, fame: 30_000 } };
  rerender(<NetworkView state={updated} onFoundSchool={vi.fn()} />);
  expect(screen.getByText("Fama della scuola (30.000)").nextElementSibling).toHaveTextContent("+4");
  expect(screen.getByText("Fama · 30.000 / 50.000")).toBeVisible();
  openDetails();
  expect(screen.getByText("il prossimo punto a 50.000")).toBeVisible();
});

it("compares the rewards before the second Fama point and applies the council to new points only", () => {
  const base = ready();
  const state = { ...base, school: { ...base.school, fame: 9_775 } };
  const { rerender } = render(<NetworkView state={state} onFoundSchool={vi.fn()} />);
  expect(screen.getByRole("button", { name: /Reputazione da spendere 2 punti/ })).toBeVisible();
  expect(screen.getByText("Titolo accademico").nextElementSibling).toHaveTextContent("+1");
  expect(screen.getByText("Fama della scuola (9.775)").nextElementSibling).toHaveTextContent("+1");
  expect(screen.getByText("Fama · 9.775 / 10.000")).toBeVisible();
  expect(screen.getByText(/225 di Fama per il prossimo punto/)).toBeVisible();
  const bonuses = {
    ...state,
    network: { ...state.network, schoolCount: 9, reputation: 4 },
    upgrades: { ...state.upgrades, "recommendation-letters": 1, "grand-council": 1 },
  };
  rerender(<NetworkView state={bonuses} onFoundSchool={vi.fn()} />);
  expect(screen.getByText("Fama della scuola (9.775)").nextElementSibling).toHaveTextContent("+1");
  expect(screen.getByRole("button", { name: /Reputazione da spendere 10 punti/ })).toBeVisible();
  expect(screen.getByText(/Gran Consiglio/).nextElementSibling).toHaveTextContent("+3");
  expect(screen.getByText(/225 di Fama per i prossimi 2 punti/)).toBeVisible();
  expect(screen.getByText("Vinci il Nazionale")).toHaveTextContent("+4 punti");
  fireEvent.click(screen.getByRole("button", { name: "Prepara la nuova scuola" }));
  expect(screen.getByText("10 punti da spendere su 10")).toBeVisible();
});

it("keeps all ten schools selectable, pauses the wave and returns to the current school", () => {
  const state = ready();
  state.school.city = "Venezia";
  state.network.schools = Array.from({ length: 9 }, (_, i) => ({
    name: `Ordine ${i + 1}`, city: "Genova", fame: 100 * i,
  }));
  state.network.schoolCount = 9;
  render(<NetworkView state={state} onFoundSchool={vi.fn()} />);
  expect(screen.getAllByRole("button", { name: /^Scuola \d+,/ })).toHaveLength(10);
  expect(screen.getByText("10 sedi")).toBeVisible();
  fireEvent.click(screen.getByRole("button", { name: "Metti in pausa l’onda" }));
  expect(screen.getByRole("button", { name: "Riprendi l’onda" })).toBeVisible();
  fireEvent.click(screen.getByRole("button", { name: /Scuola 6,/ }));
  expect(screen.getByText(/Fama alla partenza 500/)).toBeVisible();
  fireEvent.click(screen.getByRole("button", { name: "Torna a Venezia" }));
  expect(screen.getByRole("button", { name: /Scuola 10,/ })).toHaveAttribute("aria-pressed", "true");
  fireEvent.click(screen.getByRole("button", { name: /Costellazione/ }));
  expect(career().getByText(/25\/25/)).toBeVisible();
  fireEvent.click(screen.getByRole("button", { name: /Scuola 6,/ }));
  fireEvent.click(screen.getByRole("button", { name: "Prepara la nuova scuola" }));
  expect(screen.getByRole("button", { name: /Scuola 10,/ })).toHaveAttribute("aria-pressed", "true");
  expect(screen.getByRole("button", { name: /Costellazione/ })).toHaveAttribute("aria-expanded", "false");
  expect(screen.getByRole("button", { name: "Riprendi l’onda" })).toBeVisible();
});

it("keeps the light timeline and the modal foundation flow in Outlook", () => {
  render(<NetworkView darkMode={false} state={ready()} onFoundSchool={vi.fn()} />);
  expect(screen.getByText("il prossimo punto a 5.000")).toBeVisible();
  expect(screen.queryByRole("button", { name: "Metti in pausa l’onda" })).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Fonda una nuova scuola…" }));
  expect(screen.getByRole("dialog", { name: "Fonda una nuova scuola" })).toBeVisible();
  expect(screen.getByText("0 non spesi + 1 nuovo")).toBeVisible();
  expect(screen.getByText("1 punto da spendere su 1")).toBeVisible();
});

it("exposes the detailed panels when the tutorial points to them", () => {
  const state = ready();
  const { rerender } = render(<NetworkView state={state} onFoundSchool={vi.fn()} tutorialPanel="upgrades" />);
  expect(screen.getByRole("region", { name: /Potenziamenti/ })).toBeVisible();
  rerender(<NetworkView state={state} onFoundSchool={vi.fn()} tutorialPanel="keeps" />);
  expect(screen.getByRole("heading", { name: "Conservi" })).toBeVisible();
  expect(screen.queryByRole("region", { name: /Potenziamenti/ })).toBeNull();
});

it("keeps the draft on a theme change and never confirms by typing in the inline form", () => {
  const state = ready();
  const onFoundSchool = vi.fn();
  const view = (darkMode: boolean) => <NetworkView darkMode={darkMode} state={state} onFoundSchool={onFoundSchool} />;
  const { rerender } = render(view(true));
  fireEvent.click(screen.getByRole("button", { name: "Prepara la nuova scuola" }));
  fireEvent.change(screen.getByLabelText("Nome della scuola"), { target: { value: "Faro" } });
  fireEvent.submit(screen.getByRole("form", { name: "Prepara la nuova scuola" }));
  rerender(view(false));
  expect(screen.getByLabelText("Nome della scuola")).toHaveValue("Faro");
  fireEvent.keyDown(window, { key: "Escape" });
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(onFoundSchool).not.toHaveBeenCalled();
});

it("keeps a long map navigable without motion and shows the unlocked final challenge on entry", () => {
  document.documentElement.classList.add("reduce-motion");
  try {
    render(<NetworkView state={createFinaleGame(20)} onFoundSchool={vi.fn()} />);
    expect(screen.getByRole("button", { name: /Sfida Cthulhu/ })).toBeVisible();
    expect(screen.queryByRole("button", { name: /pausa l’onda/ })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Sedi precedenti" }));
    expect(screen.getByRole("button", { name: /Scuola 1,/ })).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(screen.getByRole("button", { name: /^Torna a/ }));
    expect(screen.getByRole("button", { name: /Scuola 21,/ })).toHaveAttribute("aria-pressed", "true");
  } finally {
    document.documentElement.classList.remove("reduce-motion");
  }
});

it("paginates 52 schools from the active school to the mother school and back", () => {
  const state = createFinaleGame(51);
  state.network.schools.splice(1, 1);
  state.school.city = "Cagliari";
  render(<NetworkView state={state} onFoundSchool={vi.fn()} />);
  const prev = screen.getByRole("button", { name: "Sedi precedenti" });
  const next = screen.getByRole("button", { name: "Sedi successive" });
  expect(screen.getByText("52 sedi")).toBeVisible();
  expect(screen.getByText("5 / 5")).toBeVisible();
  expect(next).toBeDisabled();
  const visited = new Set<number>();
  for (let page = 5; page > 0; page--) {
    const markers = screen.getAllByRole("button", { name: /^Scuola \d+,/ });
    expect(markers.length).toBeLessThanOrEqual(11);
    for (const marker of markers) visited.add(Number(marker.getAttribute("aria-label")!.split(/[, ]/)[1]));
    if (page > 1) fireEvent.click(prev);
  }
  expect(visited.size).toBe(51);
  expect(visited.has(2)).toBe(false);
  expect(prev).toBeDisabled();
  expect(screen.getByRole("button", { name: /Scuola 1, .*sede madre/ })).toBeVisible();
  fireEvent.click(screen.getByRole("button", { name: "Archivio, 1 sede" }));
  expect(screen.getByText("1 sede storica")).toBeVisible();
  fireEvent.click(next);
  expect(screen.getByText("2 / 5")).toBeVisible();
  fireEvent.click(screen.getByRole("button", { name: "Torna a Cagliari" }));
  expect(screen.getByRole("button", { name: /Scuola 52,/ })).toHaveAttribute("aria-pressed", "true");
});

it("keeps the active school and the next marker together when the first page fills up", () => {
  render(<NetworkView state={createFinaleGame(10)} onFoundSchool={vi.fn()} />);
  expect(screen.getByRole("button", { name: /Scuola 11,/ })).toHaveAttribute("aria-pressed", "true");
  expect(screen.getByText("Prossima")).toBeVisible();
  expect(screen.getByText("2 / 2")).toBeVisible();
  expect(screen.getAllByRole("button", { name: /^Scuola \d+,/ })).toHaveLength(4);
});
