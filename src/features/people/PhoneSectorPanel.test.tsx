import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { createInitialState } from "../../game/engine";
import type { CollaboratorMasteryRole, GameState } from "../../game/types";
import { CollaboratorSectorPanel } from "./CollaboratorSectorPanel";

afterEach(cleanup);

function panel(state: GameState, role: CollaboratorMasteryRole = "writing", showScene = true) {
  return <CollaboratorSectorPanel state={state} role={role} showScene={showScene}
    collaboratorsById={new Map(state.collaborators.map(c => [c.id, c]))}
    onStartTraining={vi.fn()} onClose={vi.fn()} />;
}

it("apre lo studio già allestito e permette di trovare e aprire i collaboratori per email", () => {
  const state = createInitialState(1_000);
  state.unlocks.social = true;
  state.school.followers = 1368;
  state.collaborators = [{
    id: "writer", contactId: state.contacts[0].id, displayName: "Ada Rossi", joinedAt: 1_000,
    assignment: "writing", forms: [], instructorForms: [], rarity: "ultra-rare",
    mastery: { writing: 2000, events: 0, equipment: 0, instructor: 0 },
  }];
  const { container } = render(panel(state));
  const social = within(screen.getByRole("dialog", { name: "Social" }));
  expect(container.querySelector("#rd-video")).toHaveAttribute("opacity", "1");
  expect(container.querySelector(".phone-sector-scene .follower-counter")).toHaveTextContent("1368");
  expect(social.getByText("1.368")).toBeVisible();
  expect(social.getByText("+3,42%")).toBeVisible();
  expect(social.getByRole("progressbar", { name: "Contenuti" })).toBeVisible();
  const search = social.getByRole("searchbox");
  fireEvent.change(search, { target: { value: "nessuna-corrispondenza" } });
  expect(social.getByText("Nessuno corrisponde ai filtri")).toBeVisible();
  fireEvent.change(search, { target: { value: state.contacts[0].email } });
  fireEvent.click(social.getByRole("button", { name: "Apri dettagli di Ada Rossi" }));
  const profile = screen.getByRole("dialog", { name: "Scheda collaboratore" });
  expect(profile).toBeVisible();
  expect(profile.querySelector(".editorial-scene.is-social")).toBeInTheDocument();
  expect(profile.querySelector(".follower-counter")).toHaveTextContent("1368");
  expect(container.querySelectorAll("#rd-video")).toHaveLength(1);
  expect(within(profile).queryByRole("combobox")).toBeNull();
  expect(profile.querySelector(".staff-forms")).toHaveAttribute("open");
  fireEvent.click(within(profile).getByRole("button", { name: "Chiudi scheda collaboratore" }));
  expect(social.getByRole("searchbox")).toHaveValue(state.contacts[0].email);
  expect(container.querySelector(".phone-sector-scene .editorial-scene")).toBeInTheDocument();
  expect(container.querySelectorAll("#rd-video")).toHaveLength(1);
});

it("mostra Redazione prima dello sblocco e conserva il riepilogo classico senza scena", () => {
  const state = createInitialState(1_000);
  state.statistics.emailsSent = 40;
  state.statistics.trialsBooked = 10;
  const { container, rerender } = render(panel(state));
  expect(screen.getByText("Email inviate")).toBeVisible();
  expect(screen.getByText("25%")).toBeVisible();
  expect(container.querySelector(".phone-sector-scene .editorial-scene")).not.toHaveClass("is-social");
  expect(screen.queryByText("Sponsor al mese")).toBeNull();
  rerender(panel({ ...state, unlocks: { ...state.unlocks, social: true } }, "writing", false));
  expect(screen.getByText("Sponsorizzazioni")).toBeVisible();
  expect(container.querySelector(".phone-sector-scene")).toBeNull();
});

it.each([
  ["events", "Eventi completati", "Contatti ottenuti"],
  ["equipment", "Spade libere", "Spade riparate"],
  ["gadget", "Pezzi del mese", "Ricavi del mese"],
] as const)("mostra i risultati e la maestria di %s anche con un livello di scrittura diverso", (role, first, second) => {
  const state = createInitialState(1_000);
  state.unlocks.gadget = true;
  state.collaborators = [{
    id: "worker", contactId: state.contacts[0].id, displayName: "Ada Rossi", joinedAt: 1_000,
    assignment: role, forms: [], instructorForms: [], rarity: "ultra-rare",
    mastery: { writing: 0, events: 0, equipment: 0, instructor: 0, [role]: 2000 },
  }];
  const { container } = render(panel(state, role));
  expect(screen.getByText(first)).toBeVisible();
  expect(screen.getByText(second)).toBeVisible();
  expect(container.querySelectorAll(".sector-scene")).toHaveLength(1);
  expect(container.querySelector(".sector-scene-chip")).toBeNull();
  expect(screen.getByRole("button", { name: "Apri dettagli di Ada Rossi" })).toHaveTextContent("Cavaliere");
  fireEvent.click(screen.getByRole("button", { name: "Filtri" }));
  const reset = screen.getByRole("button", { name: "Azzera filtri" });
  expect(reset).toBeDisabled();
  fireEvent.click(screen.getByRole("button", { name: "Novizio" }));
  expect(screen.getByText("Nessuno corrisponde ai filtri")).toBeVisible();
  expect(reset).toBeEnabled();
  fireEvent.click(reset);
  expect(screen.getByRole("button", { name: "Apri dettagli di Ada Rossi" })).toBeVisible();
});

it("distingue la stima dalla media e le vendite sconosciute dalle vendite nulle", () => {
  const state = createInitialState(1_000);
  state.unlocks.gadget = true;
  const revenue = state.gadgets.monthlyRevenue;
  revenue.totals.keychain = 80;
  delete revenue.units;
  const { container, rerender } = render(panel(state, "gadget"));
  expect(screen.getByText("Stima mensile")).toBeVisible();
  expect(container.querySelector(".phone-sector-results")).toHaveTextContent("—");
  expect(screen.getByText("Nessuno qui, per ora.")).toBeVisible();
  rerender(panel({ ...state, gadgets: { ...state.gadgets,
    monthlyRevenue: { ...revenue, units: 12, recentIncome: [100, 100] },
  } }, "gadget"));
  expect(screen.getByText("Media mensile")).toBeVisible();
  expect(screen.getByText("−20%")).toBeVisible();
  expect(screen.getByText("12")).toBeVisible();
});
