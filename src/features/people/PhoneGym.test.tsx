import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { createInitialState } from "../../game/engine";
import { PeopleView } from "./PeopleView";

afterEach(cleanup);

function openGym(advanced: boolean) {
  const state = createInitialState(1_000);
  state.collaboratorManagement.aggregateViewUnlocked = advanced;
  state.unlocks = { ...state.unlocks, collaborators: true, forms: advanced, gadget: advanced };
  state.collaborators = [{
    id: "free", contactId: state.contacts[0].id, displayName: "Libero", joinedAt: 1_000,
    forms: [], instructorForms: [], assignment: null, rarity: "common",
  }];
  const change = vi.fn();
  const add = vi.fn();
  const annual = vi.fn();
  const { container } = render(<PeopleView state={state} page="gym" onPageChange={change}
    onOpenAnnualReport={annual} onAssign={vi.fn()} onStartTraining={vi.fn()}
    onIncrementCollaboratorAssignment={add} />);
  return { container, change, add, annual };
}

it("prima del Consiglio conserva le assegnazioni individuali e le sezioni sbloccate", () => {
  const { container } = openGym(false);
  expect(screen.getByRole("button", { name: "Dettagli di Libero" })).toBeVisible();
  expect(container.querySelector(".phone-sector-list")).toBeNull();
  expect(screen.queryByRole("button", { name: "Report annuale" })).toBeNull();
});

it("in Palestra distingue le assegnazioni dai collegamenti ai Corsi e ai dettagli", () => {
  const { container, add, change, annual } = openGym(true);
  expect(Array.from(container.querySelectorAll(".phone-sector-row"), row => row.getAttribute("data-sector")))
    .toEqual(["writing", "events", "equipment", "instructor", "gadget"]);
  expect(container.querySelector(".sector-scene")).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Aumenta collaboratori in Istruttori" }));
  expect(add).toHaveBeenCalledWith("instructor");
  expect(change).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: /Istruttori · Vai ai corsi/ }));
  expect(change).toHaveBeenCalledWith("training");
  fireEvent.click(screen.getByRole("button", { name: "Report annuale" }));
  expect(annual).toHaveBeenCalledOnce();
  fireEvent.click(screen.getByRole("button", { name: "Gestisci Gadget" }));
  const detail = within(screen.getByRole("dialog", { name: "Gadget" }));
  expect(detail.getByText("Ricavi del mese")).toBeVisible();
  expect(detail.queryByText("Forme coperte")).toBeNull();
  fireEvent.click(detail.getByRole("button", { name: "Chiudi pannello Gadget" }));
  expect(screen.queryByRole("dialog")).toBeNull();
});
