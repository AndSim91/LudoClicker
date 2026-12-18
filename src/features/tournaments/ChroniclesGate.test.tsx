import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createInitialState } from "../../game/engine";
import { GameStateProvider } from "../../game/GameStateContext";
import type { Contact, GameState } from "../../game/types";
import { gymRoster } from "../people/gymRoster";
import { memberProfile } from "../people/memberProfile";
import { ChroniclesView } from "./ChroniclesView";

function roster() {
  const state = createInitialState(1000);
  state.appearancePurchases = ["hair:braid", "hair:bun", "blade:fuchsia"];
  state.tournaments.chronicles = { unlocked: true, keys: 1 };
  state.contacts = Array.from({ length: 6 }, (_, index): Contact => ({
    ...state.contacts[0], id: `member-${index}`, status: "enrolled", rarity: "common",
    specialProfileId: undefined, secretLegendaryId: undefined, firstName: "Ada", lastName: String(index),
    gender: "female", favorite: index < 2, forms: index ? ["form-1", "form-2"] : ["form-1", "form-2", "course-y"],
  }));
  state.contacts[0].appearance = { hair: "braid", blade: "#ff52cc", tunic: "#32b87c" };
  return state;
}

function view(state: GameState, selectedIds: string[], onApplyAppearance = vi.fn()) {
  return <GameStateProvider state={state}>
    <ChroniclesView state={state} selectedIds={selectedIds} onSelect={vi.fn()} onStartTournament={vi.fn()}
      onApplyAppearance={onApplyAppearance} />
  </GameStateProvider>;
}

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  document.documentElement.classList.remove("reduce-motion");
});

describe("La convocazione dei sei", () => {
  it("scagliona il richiamo e aspetta l'ultima stella senza riavviare la scena per un nuovo taglio", () => {
    vi.useFakeTimers();
    const state = roster();
    const ids = state.contacts.map(c => c.id);
    const { container, rerender } = render(view(state, ids));
    const hall = container.querySelector(".convocation-hall");
    act(() => { vi.advanceTimersByTime(600); });
    expect(container.querySelectorAll(".chronicles-gate .athlete-figure")).toHaveLength(2);
    expect(hall).toHaveAttribute("data-open", "false");
    act(() => { vi.advanceTimersByTime(3600); });
    expect(hall).toHaveAttribute("data-open", "true");
    const contacts = state.contacts.map(c => ({ ...c, appearance: { hair: "bun" as const } }));
    rerender(view({ ...state, contacts }, ids));
    expect(container.querySelectorAll('.chronicles-gate [data-hair="bun"]')).toHaveLength(6);
    expect(hall).toHaveAttribute("data-open", "true");
  });

  it("segue i sei ID, richiude le porte e mantiene l'aspetto quando cambia l'ordine", () => {
    vi.useFakeTimers();
    document.documentElement.classList.add("reduce-motion");
    const state = roster();
    const ids = state.contacts.map(c => c.id);
    const { container, rerender } = render(view(state, ids));
    act(() => { vi.advanceTimersByTime(35); });
    const hall = container.querySelector(".convocation-hall");
    expect(hall).toHaveAttribute("data-open", "true");
    const slots = () => container.querySelectorAll(".chronicles-gate .is-present");
    expect(slots()).toHaveLength(6);
    expect(slots()[0].querySelector(".athlete-figure")).toHaveAttribute("data-hair", "braid");
    expect(slots()[0].querySelector(".sport-light")).toHaveAttribute("color", "#ff52cc");
    expect(slots()[1].querySelector(".sport-light")).toHaveAttribute("color", "#6fb6ff");
    rerender(view(state, ids.slice(0, 5).reverse()));
    expect(hall).toHaveAttribute("data-open", "false");
    expect(slots()[4]).toHaveAttribute("data-athlete", ids[0]);
    expect(slots()[4].querySelector(".sport-light")).toHaveAttribute("color", "#ff52cc");
    rerender(view(state, []));
    expect(slots()).toHaveLength(0);
  });

  it("offre l'editor ai soli preferiti, blocca i colori prima di Y e consente di ripristinare", () => {
    const state = roster();
    const apply = vi.fn();
    render(view(state, state.contacts.map(c => c.id), apply));
    expect(screen.getAllByRole("button", { name: /Personalizza/ })).toHaveLength(2);
    fireEvent.click(screen.getByRole("button", { name: "Personalizza Ada 1" }));
    const locked = within(screen.getByRole("dialog"));
    expect(locked.getByRole("button", { name: "Lama Blu" })).toBeDisabled();
    expect(locked.getByText(/dopo aver superato il Corso Y/)).toBeVisible();
    expect(locked.queryByRole("button", { name: "Sottotunica Verde" })).toBeNull();
    fireEvent.click(locked.getByRole("button", { name: /Chiudi/ }));
    expect(apply).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Personalizza Ada 0" }));
    const editor = within(screen.getByRole("dialog"));
    expect(editor.getByRole("button", { name: "Lama Fucsia" })).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(editor.getByRole("button", { name: "Ripristina aspetto" }));
    fireEvent.click(editor.getByRole("button", { name: "Applica" }));
    expect(apply).toHaveBeenCalledWith("member-0", {});
  });

  it("legge il grado dal collaboratore e condivide aspetto e colori con la palestra", () => {
    const { contacts: [contact], appearancePurchases } = roster();
    const student = { contactId: contact.id, forms: contact.forms };
    const before = { ...contact, forms: ["form-1" as const] };
    expect(memberProfile(before, before)).toMatchObject({ uniform: "novice", saber: "#6fb6ff" });
    const kit = memberProfile(before, student, "presentation", appearancePurchases);
    expect(kit).toMatchObject({ uniform: "#32b87c", saber: "#ff52cc", hair: "braid" });
    expect(gymRoster([before], [student], [], 1, appearancePurchases)[0](0)).toEqual(kit);
  });
});
