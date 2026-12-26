import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { createInitialState } from "../../game/engine";
import type { GameState } from "../../game/types";
import { PeopleView } from "./PeopleView";

afterEach(() => {
  cleanup();
  delete document.documentElement.dataset.theme;
});

function openGym(advanced: boolean, setup?: (state: GameState) => void) {
  const state = createInitialState(1_000);
  state.collaboratorManagement.aggregateViewUnlocked = advanced;
  state.unlocks = { ...state.unlocks, collaborators: true, forms: advanced, gadget: advanced };
  state.collaborators = [{
    id: "free", contactId: state.contacts[0].id, displayName: "Libero", joinedAt: 1_000,
    forms: [], instructorForms: [], assignment: null, rarity: "common",
  }];
  setup?.(state);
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
  expect(container.querySelector(".phone-sector-grid")).toBeNull();
  expect(screen.queryByRole("button", { name: "Corsi" })).toBeNull();
  expect(screen.getByRole("button", { name: "Iscritti" })).toBeVisible();
  expect(screen.queryByRole("button", { name: "Report annuale" })).toBeNull();
});

it("integra il traguardo nel badge Iscritti sulla palestra", () => {
  const { container } = openGym(false);
  const scene = container.querySelector(".phone-gym-hero");
  expect(scene).not.toHaveTextContent("Palestra di fortuna");
  const members = screen.getByRole("button", { name: "Iscritti" });
  expect(scene).toContainElement(members);
  expect(members).toHaveTextContent("0 / 25");
  expect(members).toHaveAccessibleDescription(/25 al traguardo/);
  expect(members.querySelector("progress")).toHaveAttribute("max", "25");
  expect(screen.getByRole("button", { name: "Ingrandisci palestra" })).toHaveAttribute("title", "Palestra di fortuna");
});

it("dopo il Consiglio mostra un solo badge per scena e lo legge sul comando del settore", () => {
  const { container } = openGym(true, state => {
    state.unlocks.social = true;
    state.school.followers = 123;
    state.school.euros = 500;
    state.monthlyEventContacts = { total: 1, recent: [18, 0, 45] };
    state.collaborators[0].assignment = "equipment";
    state.equipment.damagedSwords = 1;
    state.equipment.availableSwords--;
    state.gadgets.monthlyRevenue.totals.keychain = 42;
    state.gadgets.monthlyRevenue.recentIncome = [112, 0, 260];
  });
  for (const card of container.querySelectorAll(".phone-sector-card")) {
    expect(card.querySelectorAll(".sector-scene-chip")).toHaveLength(1);
  }
  expect(screen.getByRole("button", { name: "Gestisci Social" })).toHaveAccessibleDescription(/123 follower, 12,30\s*€\/mese/);
  expect(screen.getByRole("button", { name: "Gestisci Eventi" })).toHaveAccessibleDescription("Media 21 contatti");
  expect(screen.getByRole("button", { name: "Gestisci Attrezzatura" })).toHaveAccessibleDescription("Riparazione 0%");
  expect(screen.getByRole("button", { name: "Gestisci Gadget" })).toHaveAccessibleDescription("Media 124 €/mese");
});

it("distingue il primo mese da una media pari a zero", () => {
  openGym(true, state => {
    state.monthlyEventContacts = { total: 27, recent: [] };
  });
  expect(screen.getByRole("button", { name: "Gestisci Eventi" })).toHaveAccessibleDescription("Media a fine mese");
  expect(screen.getByRole("button", { name: "Gestisci Gadget" })).toHaveAccessibleDescription("Stima 0 €/mese");
});

it("mantiene la media anche con un solo mese chiuso senza risultati", () => {
  openGym(true, state => {
    state.monthlyEventContacts = { total: 27, recent: [0] };
    state.gadgets.monthlyRevenue.recentIncome = [0];
  });
  expect(screen.getByRole("button", { name: "Gestisci Eventi" })).toHaveAccessibleDescription("Media 0 contatti");
  expect(screen.getByRole("button", { name: "Gestisci Gadget" })).toHaveAccessibleDescription("Media 0 €/mese");
});

it("prima dei primi ricavi segue i contenuti e durante la manutenzione indica l’usura residua", () => {
  openGym(true, state => {
    state.unlocks.social = true;
    state.automation.socialContentBuffer = 25_000;
    state.collaborators[0].assignment = "writing";
    state.collaborators.push({ ...state.collaborators[0], id: "repair", assignment: "equipment" });
    state.school.euros = 500;
    state.equipment.wear = 38;
  });
  expect(screen.getByRole("button", { name: "Gestisci Social" })).toHaveAccessibleDescription("0 follower, Contenuti 50%");
  expect(screen.getByRole("button", { name: "Gestisci Eventi" })).toHaveAccessibleDescription("Nessun addetto");
  expect(screen.getByRole("button", { name: "Gestisci Attrezzatura" })).toHaveAccessibleDescription("Usura 38/100");
});

it("in Palestra distingue le assegnazioni dai collegamenti ai Corsi e ai dettagli", () => {
  const { container, add, change, annual } = openGym(true);
  expect(Array.from(container.querySelectorAll(".phone-sector-card"), card => card.getAttribute("data-sector")))
    .toEqual(["writing", "events", "equipment", "gadget"]);
  expect(container.querySelectorAll(".phone-sector-grid .sector-scene-art")).toHaveLength(4);
  expect(container.querySelector(".sector-scene-data")).toBeNull();
  expect(container.querySelector(".sector-scene.is-gadget")).toHaveClass("is-idle");
  fireEvent.click(screen.getByRole("button", { name: "Aumenta collaboratori in Gadget" }));
  expect(add).toHaveBeenCalledWith("gadget");
  expect(change).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Iscritti" }));
  expect(change).toHaveBeenCalledWith("members");
  fireEvent.click(screen.getByRole("button", { name: "Corsi" }));
  expect(change).toHaveBeenCalledWith("training");
  fireEvent.click(screen.getByRole("button", { name: "Report annuale" }));
  expect(annual).toHaveBeenCalledOnce();
  const port = container.querySelector(".phone-sector-grid .sector-scene.is-events");
  fireEvent.click(screen.getByRole("button", { name: "Gestisci Gadget" }));
  const detail = within(screen.getByRole("dialog", { name: "Gadget" }));
  expect(container.querySelectorAll(".sector-scene.is-gadget")).toHaveLength(1);
  expect(container.querySelector(".phone-sector-scene .sector-scene.is-gadget")).toBeInTheDocument();
  expect(port).not.toBeVisible();
  expect(detail.getByText("Ricavi del mese")).toBeVisible();
  expect(detail.queryByText("Forme coperte")).toBeNull();
  fireEvent.click(detail.getByRole("button", { name: "Chiudi pannello Gadget" }));
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(container.querySelectorAll(".phone-sector-grid .sector-scene-art")).toHaveLength(4);
  expect(container.querySelector(".phone-sector-grid .sector-scene.is-events")).toBe(port);
  expect(port).toBeVisible();
});

it("in Corsi segue i cambi di palestra senza montare i duelli", () => {
  const state = createInitialState(1_000);
  state.unlocks.collaborators = true;
  state.collaboratorManagement.aggregateViewUnlocked = true;
  const courses = (activeMembers: number) => (
    <PeopleView page="training" state={{ ...state, school: { ...state.school, activeMembers } }}
      onPageChange={vi.fn()} onAssign={vi.fn()} onStartTraining={vi.fn()} />
  );
  const { container, rerender } = render(courses(20));
  for (const [members, threshold] of [[20, 0], [121, 100], [500, 500], [10_000, 10_000]]) {
    rerender(courses(members));
    const scene = container.querySelector(".phone-courses .iscene-backdrop")!;
    expect(scene).toHaveAttribute("data-members", String(threshold));
    expect(container.querySelector(".gym-scene, .gym-actor, .gym-rack")).toBeNull();
    for (const layer of scene.querySelectorAll("use")) {
      expect(container.querySelectorAll(layer.getAttribute("href")!)).toHaveLength(1);
    }
  }
});

it("in Outlook mantiene la lista e i comandi degli istruttori senza disegni", () => {
  document.documentElement.dataset.theme = "light";
  const { container, add, change } = openGym(true);
  expect(container.querySelectorAll(".phone-sector-row")).toHaveLength(5);
  expect(container.querySelector(".sector-scene")).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Aumenta collaboratori in Istruttori" }));
  expect(add).toHaveBeenCalledWith("instructor");
  fireEvent.click(screen.getByRole("button", { name: /Istruttori · Vai ai corsi/ }));
  expect(change).toHaveBeenCalledWith("training");
});
