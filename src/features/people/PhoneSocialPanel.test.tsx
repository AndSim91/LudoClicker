import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { createInitialState } from "../../game/engine";
import type { GameState } from "../../game/types";
import { CollaboratorSectorPanel } from "./CollaboratorSectorPanel";

afterEach(cleanup);

function panel(state: GameState, showScene = true) {
  return <CollaboratorSectorPanel state={state} role="writing" showScene={showScene}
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
  expect(social.getByText("1.368")).toBeVisible();
  expect(social.getByText("+3,42%")).toBeVisible();
  expect(social.getByRole("progressbar", { name: "Contenuti" })).toBeVisible();
  const search = social.getByRole("searchbox");
  fireEvent.change(search, { target: { value: "nessuna-corrispondenza" } });
  expect(social.getByText("Nessuno corrisponde ai filtri")).toBeVisible();
  fireEvent.change(search, { target: { value: state.contacts[0].email } });
  fireEvent.click(social.getByRole("button", { name: "Apri dettagli di Ada Rossi" }));
  expect(screen.getByRole("dialog", { name: "Scheda collaboratore" })).toBeVisible();
});

it("mantiene il riepilogo classico in Redazione e nei pannelli senza scena", () => {
  const state = createInitialState(1_000);
  const { container, rerender } = render(panel(state));
  expect(screen.getByText("Email inviate")).toBeVisible();
  expect(container.querySelector(".social-overview")).toBeNull();
  rerender(panel({ ...state, unlocks: { ...state.unlocks, social: true } }, false));
  expect(screen.getByText("Sponsorizzazioni")).toBeVisible();
  expect(container.querySelector(".social-overview")).toBeNull();
});
