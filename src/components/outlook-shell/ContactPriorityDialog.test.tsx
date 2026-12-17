import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createInitialState } from "../../game/engine";
import { setContactEmailPriority } from "../../game/contactEmailPriority";
import { ContactPriorityDialog } from "./ContactPriorityDialog";

afterEach(() => cleanup());

describe("ContactPriorityDialog", () => {
  it("hides the current draft and uses rarity colors for the entire queue", () => {
    const state = createInitialState(1_000);
    const [writing, next, waiting] = state.contacts;
    state.contacts = [
      { ...writing, firstName: "Giulia", lastName: "Neri", rarity: "rare" },
      { ...next, firstName: "Silvio", lastName: "Longo", rarity: "ultra-rare", prioritizedForEmail: true },
      {
        ...waiting,
        firstName: "Marco",
        lastName: "Palena",
        rarity: "legendary",
        specialProfileId: "marco-palena",
        secretLegendaryId: "marco-palena",
      },
    ];

    render(<ContactPriorityDialog state={state} onPrioritize={vi.fn()} onClose={vi.fn()} />);

    expect(screen.queryByText("Giulia Neri")).not.toBeInTheDocument();
    expect(screen.getByText("Silvio Longo")).toHaveClass("rarity-name", "rarity-ultra-rare");
    expect(screen.getByText("Ultra Raro")).toHaveClass("rarity-name", "rarity-ultra-rare");
    expect(screen.getByText("Marco Palena")).toHaveClass("rarity-name", "rarity-secret-legendary");
    expect(screen.getByText("Leggendario Segreto")).toHaveClass("rarity-name", "rarity-secret-legendary");
  });

  it("lists the waiting contacts and marks the next email", () => {
    const initial = createInitialState(1_000);
    const onPrioritize = vi.fn();

    render(
      <ContactPriorityDialog state={initial} onPrioritize={onPrioritize} onClose={() => undefined} />,
    );

    const [, first] = initial.contacts;
    expect(screen.getByText("Contatti da contattare")).toBeInTheDocument();
    expect(screen.getByText(`${first.firstName} ${first.lastName}`)).toBeInTheDocument();
    expect(screen.getByText("Prossima email")).toBeInTheDocument();
    expect(screen.getAllByText("Metti per primo")).toHaveLength(initial.contacts.length - 2);

    // Il primo pulsante «Metti per primo» sta nella riga del contatto che segue
    // quello già in cima: la priorità va a lui.
    const firstButton = screen.getAllByText("Metti per primo")[0];
    const rowName = firstButton.closest("li")?.querySelector("strong")?.textContent;
    fireEvent.click(firstButton);
    const chosen = initial.contacts.find(
      (contact) => `${contact.firstName} ${contact.lastName}` === rowName,
    );
    expect(chosen).toBeDefined();
    expect(onPrioritize).toHaveBeenCalledWith(chosen!.id);
  });

  it("moves clicked names to the front while the scroll position and focused row stay put", () => {
    const initial = createInitialState(1_000);
    const [a, b] = initial.contacts.slice(-2);
    const onPrioritize = vi.fn();
    const onClose = vi.fn();
    const { rerender } = render(
      <ContactPriorityDialog state={initial} onPrioritize={onPrioritize} onClose={onClose} />,
    );
    const dialog = screen.getByRole("dialog");
    dialog.scrollTop = 120;
    const lastRow = screen.getAllByRole("listitem").at(-1)!;
    const button = lastRow.querySelector("button")!;
    button.focus();

    let state = initial;
    for (const contact of [b, a]) {
      fireEvent.click(lastRow.querySelector("strong")!);
      expect(onPrioritize).toHaveBeenLastCalledWith(contact.id);
      state = setContactEmailPriority(state, contact.id);
      rerender(<ContactPriorityDialog state={state} onPrioritize={onPrioritize} onClose={onClose} />);
      expect(dialog.scrollTop).toBe(120);
      expect(button).toHaveFocus();
    }

    const rows = screen.getAllByRole("listitem");
    expect(rows[0]).toHaveTextContent(`${a.firstName} ${a.lastName}`);
    expect(rows[0]).toHaveTextContent("Prossima email");
    expect(rows[1]).toHaveTextContent(`${b.firstName} ${b.lastName}`);
    expect(state.contacts.map((contact) => contact.id)).toEqual(initial.contacts.map((contact) => contact.id));
  });

  it("closes with Escape", () => {
    const onClose = vi.fn();
    render(
      <ContactPriorityDialog state={createInitialState(1_000)} onPrioritize={() => undefined} onClose={onClose} />,
    );

    fireEvent.keyDown(window, { key: "Escape" });
    expect(onClose).toHaveBeenCalledOnce();
  });
});
