import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { createInitialState } from "../../game/engine";
import { createFinaleGame } from "../../game/testing/finale";
import type { GameState } from "../../game/types";
import { NetworkView } from "./NetworkView";

afterEach(() => cleanup());

function openDetails() {
  fireEvent.click(screen.getByRole("button", { name: /Cosa conservi/ }));
}

const ready = (): GameState => {
  const initial = createInitialState(1_000);
  // An Accademico title (2 points) and no Fama: 2 points to spend.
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
  expect(screen.queryByText("1/25")).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Costellazione" }));
  expect(screen.getByText("1/25")).toBeVisible();
  expect(screen.getByText(/Coordinamento multi-sede e Il tempo è denaro/)).toBeVisible();
  expect(screen.getByText(/Lucca Comics & Games/)).toBeVisible();
  expect(screen.queryByText(/Cthulhu/)).toBeNull();
  rerender(view({ ...state, network: { ...state.network, schoolCount: 8 } }));
  expect(screen.getByText(/Gran Consiglio/)).toBeVisible();
  expect(screen.getByText("21/25")).toBeVisible();
  rerender(view(createFinaleGame()));
  expect(screen.getByText(/25\/25/)).toBeVisible();
  expect(screen.getByText(/24\/24/)).toBeVisible();
  fireEvent.click(screen.getByRole("button", { name: /Sfida Cthulhu nei Tornei/ }));
  expect(onOpenCthulhu).toHaveBeenCalledOnce();
});

it("separates saved points from new ones and only includes the national bonus after a win", () => {
  const base = ready();
  const state = { ...base, school: { ...base.school, fame: 960 } };
  const { rerender } = render(<NetworkView state={state} onFoundSchool={vi.fn()} />);
  openDetails();
  expect(screen.getByText("Punti non spesi").nextElementSibling).toHaveTextContent(/^0$/);
  expect(screen.getByText("Nuovi punti alla fondazione").nextElementSibling).toHaveTextContent(/^\+6$/);
  expect(screen.getByText("Totale da spendere").nextElementSibling).toHaveTextContent(/^6$/);
  expect(screen.getByText(/vinci il Nazionale in Arena o Stile/).closest("li")).toHaveTextContent("+3 possibili");

  const won = {
    ...state,
    network: { ...state.network, reputation: 4 },
    tournaments: { ...state.tournaments, nationalTitlesCurrentSchool: 2 },
  };
  rerender(<NetworkView state={won} onFoundSchool={vi.fn()} />);
  expect(screen.getByText("Punti non spesi").nextElementSibling).toHaveTextContent(/^4$/);
  expect(screen.getByText("Nuovi punti alla fondazione").nextElementSibling).toHaveTextContent(/^\+9$/);
  expect(screen.getByText("Totale da spendere").nextElementSibling).toHaveTextContent(/^13$/);
  expect(screen.getByText(/Bonus incluso/).closest("li")).toHaveTextContent(/\+3$/);
  fireEvent.click(screen.getByRole("button", { name: "Prepara la nuova scuola" }));
  expect(screen.getByText("13 punti da spendere su 13")).toBeVisible();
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
  const state = { ...base, network: { ...base.network, reputationUpgrades: { genetics: 3 } } };
  render(<NetworkView state={state} onFoundSchool={onFoundSchool} onFoundationOpenChange={onFoundationOpenChange} />);
  fireEvent.click(screen.getByRole("button", { name: "Prepara la nuova scuola" }));
  expect(onFoundationOpenChange).toHaveBeenLastCalledWith(true);

  expect(screen.queryByLabelText("Colore")).not.toBeInTheDocument();
  expect(screen.getByLabelText("Nome della scuola")).toHaveAttribute("placeholder", "Es. Ordine delle Onde");
  expect(screen.getByLabelText("Città")).toHaveAccessibleDescription(/Puoi tenere la città attuale/);

  // The 3 points spent in an earlier school show, white, and cannot be taken back.
  expect(screen.getByLabelText("Genetica: 3")).toHaveTextContent(/^3$/);
  expect(screen.getByRole("button", { name: "Togli un punto da Genetica" })).toBeDisabled();
  // Only the 2 points of the Accademico: each + turns gold, then the others stop.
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

it("draws the schools left on the map and collapses the older ones", () => {
  const initial = ready();
  const schools = [{ name: "Ordine delle Onde", city: "Genova", fame: 900 }, { name: "Lame del Faro", city: "Trieste" }];
  render(<NetworkView state={{ ...initial, network: { ...initial.network, schools, schoolCount: 12, monthlyRent: 1_450 } }} onFoundSchool={vi.fn()} />);

  expect(screen.getByText("13 sedi")).toBeInTheDocument();
  expect(screen.getByText("altre 10")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: /Lame del Faro/ }));
  expect(screen.getByText("N° 12 · Lame del Faro · Trieste · Fama non registrata")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: /Scuola 1, Ordine delle Onde/ }));
  openDetails();
  expect(screen.getByText(/N° 1 · Ordine delle Onde · Genova · Fama alla partenza 900 · Sede madre/)).toBeInTheDocument();
  expect(screen.getByText(/^1\.?450,00 €\/mese$/)).toBeInTheDocument();
});

it("shows the Chronicles row only once they are unlocked, with the tournament points of 15/10", () => {
  const base = ready();
  const { unmount } = render(<NetworkView state={base} onFoundSchool={vi.fn()} />);
  openDetails();
  expect(screen.queryByText("Chronicles of Ludosport")).not.toBeInTheDocument();
  expect(screen.getByText("Champion's Arena").closest("li")).toHaveTextContent("+4 possibili");
  unmount();

  const chronicles = { ...base.tournaments.chronicles, unlocked: true };
  render(<NetworkView state={{ ...base, tournaments: { ...base.tournaments, chronicles } }} onFoundSchool={vi.fn()} />);
  openDetails();
  expect(screen.getByText("Chronicles of Ludosport").closest("li")).toHaveTextContent("+5 possibili");
});

it("compares the real rewards at 735 Fama and applies the council to new points only", () => {
  const base = ready();
  const state = { ...base, school: { ...base.school, fame: 735 } };
  const { rerender } = render(<NetworkView state={state} onFoundSchool={vi.fn()} />);
  expect(screen.getByText("5 punti Reputazione")).toBeVisible();
  expect(screen.getByText("2 per l’Accademico + 3 per la Fama")).toBeVisible();
  expect(screen.getByText("735 / 960")).toBeVisible();
  expect(screen.getByText(/225 di Fama per 1 punto extra/)).toBeVisible();
  const bonuses = {
    ...state,
    network: { ...state.network, reputation: 4 },
    upgrades: { ...state.upgrades, "recommendation-letters": 1, "grand-council": 1 },
  };
  rerender(<NetworkView state={bonuses} onFoundSchool={vi.fn()} />);
  expect(screen.getByText("16 punti Reputazione")).toBeVisible();
  expect(screen.getByText(/225 di Fama per 2 punti extra/)).toBeVisible();
  expect(screen.getByText(/Nazionale per altri 6 punti/)).toBeVisible();
  fireEvent.click(screen.getByRole("button", { name: "Prepara la nuova scuola" }));
  expect(screen.getByText("16 punti da spendere su 16")).toBeVisible();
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
  fireEvent.click(screen.getByRole("button", { name: "Costellazione" }));
  expect(screen.getByText("23/25")).toBeVisible();
  fireEvent.click(screen.getByRole("button", { name: /Scuola 6,/ }));
  fireEvent.click(screen.getByRole("button", { name: "Prepara la nuova scuola" }));
  expect(screen.getByRole("button", { name: /Scuola 10,/ })).toHaveAttribute("aria-pressed", "true");
  expect(screen.getByRole("button", { name: "Costellazione" })).toHaveAttribute("aria-expanded", "false");
  expect(screen.getByRole("button", { name: "Riprendi l’onda" })).toBeVisible();
});

it("keeps the light timeline and the modal foundation flow in Outlook", () => {
  render(<NetworkView darkMode={false} state={ready()} onFoundSchool={vi.fn()} />);
  expect(screen.queryByRole("button", { name: "Metti in pausa l’onda" })).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Fonda una nuova scuola…" }));
  expect(screen.getByRole("dialog", { name: "Fonda una nuova scuola" })).toBeVisible();
});

it("exposes the detailed panels when the tutorial points to them", () => {
  render(<NetworkView state={ready()} onFoundSchool={vi.fn()} tutorialDetails />);
  expect(screen.getByRole("region", { name: /Potenziamenti/ })).toBeVisible();
  expect(screen.getByRole("heading", { name: "Resta per sempre" })).toBeVisible();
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
    fireEvent.click(screen.getByRole("button", { name: "« Sede madre" }));
    expect(screen.getByRole("button", { name: /Scuola 1,/ })).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(screen.getByRole("button", { name: /^Torna a/ }));
    expect(screen.getByRole("button", { name: /Scuola 21,/ })).toHaveAttribute("aria-pressed", "true");
  } finally {
    document.documentElement.classList.remove("reduce-motion");
  }
});
