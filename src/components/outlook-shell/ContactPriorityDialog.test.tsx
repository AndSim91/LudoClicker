import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createInitialState } from "../../game/engine";
import { setContactEmailPriority } from "../../game/contactEmailPriority";
import { ContactPriorityDialog } from "./ContactPriorityDialog";

afterEach(() => cleanup());

describe("ContactPriorityDialog", () => {
  it("uses rarity colors for the draft, next recipient and waiting contacts", () => {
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

    expect(screen.getByText("Giulia Neri")).toHaveClass("rarity-name", "rarity-rare");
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

  it("moves the chosen recipient to the top without changing the order of the stored contacts", () => {
    const initial = createInitialState(1_000);
    const last = initial.contacts.at(-1)!;
    const chosen = setContactEmailPriority(initial, last.id);
    render(<ContactPriorityDialog state={chosen} onPrioritize={vi.fn()} onClose={vi.fn()} />);
    const rows = screen.getAllByRole("listitem");
    expect(rows[0]).toHaveTextContent(`${last.firstName} ${last.lastName}`);
    expect(rows[0]).toHaveTextContent("Prossima email");
    expect(rows[1]).toHaveTextContent(initial.contacts[1].firstName);
    expect(chosen.contacts.at(-1)?.id).toBe(last.id);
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
