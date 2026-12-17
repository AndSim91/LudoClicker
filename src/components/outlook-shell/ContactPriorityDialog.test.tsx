import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createInitialState } from "../../game/engine";
import { setContactEmailPriority } from "../../game/contactEmailPriority";
import { sendEmail } from "../../game/writingFlow";
import { ContactPriorityDialog } from "./ContactPriorityDialog";

afterEach(() => cleanup());

describe("ContactPriorityDialog", () => {
  it("shows the draft outside the reorderable queue and keeps rarity colors", () => {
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

    const draft = screen.getByText("Giulia Neri");
    expect(draft.closest(".contact-priority-row")).toHaveTextContent("Bozza in corso");
    expect(draft.closest("button, li")).toBeNull();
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
    expect(screen.getByText("Contatti · 5")).toBeInTheDocument();
    expect(screen.getByRole("list", { name: "In coda · 4" })).toBeVisible();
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

  it("accounts for outgoing emails and contacts waiting for a name", () => {
    const state = createInitialState(1_000);
    state.emails[0].status = "readyToSend";
    state.availableContactPool = [{ source: "event", rarity: "common", count: 10 }];
    const sending = sendEmail(state, 2_000);
    render(<ContactPriorityDialog state={sending} onPrioritize={vi.fn()} onClose={vi.fn()} />);
    expect(screen.getByText("Contatti · 15")).toBeVisible();
    expect(screen.getByText("In uscita").parentElement).toHaveTextContent(state.contacts[0].firstName);
    expect(screen.getByText("Bozza in corso").parentElement).toHaveTextContent(state.contacts[1].firstName);
    expect(screen.getByRole("list", { name: "In coda · 13" })).toBeVisible();
    expect(screen.getAllByRole("listitem")).toHaveLength(3);
    expect(screen.getByText(/ultimi 10 contatti/)).toBeVisible();
  });

  it("keeps the only draft visible when the queue is empty", () => {
    const state = createInitialState(1_000);
    state.contacts = state.contacts.slice(0, 1);
    render(<ContactPriorityDialog state={state} onPrioritize={vi.fn()} onClose={vi.fn()} />);
    expect(screen.getByText("Contatti · 1")).toBeVisible();
    expect(screen.getByText("Bozza in corso")).toBeVisible();
    expect(screen.getByText("Nessun altro contatto in coda.")).toBeVisible();
    expect(screen.queryByText("Prossima email")).toBeNull();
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
