import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { EMAIL_TEMPLATES } from "../../content/emailTemplates";
import { createInitialState } from "../../game/engine";
import { STORAGE_KEYS } from "../../shared/storageKeys";
import { Composer } from "./Composer";

afterEach(() => {
  cleanup();
  localStorage.removeItem(STORAGE_KEYS.composerFont);
});

describe("Composer", () => {
  it("uses a readable local font for plain drafts without changing the text or its progress", () => {
    const state = createInitialState(1_000, "Giulia");
    const onWrite = vi.fn();
    const composer = <Composer state={state} onWrite={onWrite} onSend={vi.fn()} onAutomaticSendingChange={vi.fn()} />;
    localStorage.setItem(STORAGE_KEYS.composerFont, JSON.stringify({ family: "unknown", size: 2 }));
    const { unmount } = render(composer);
    expect(screen.getByLabelText("Tipo di carattere")).toHaveValue("Titillium Web");
    expect(screen.getByLabelText("Dimensione carattere")).toHaveValue("18");
    expect(screen.getByText(/per iniziare…/)).toBeVisible();
    fireEvent.change(screen.getByLabelText("Tipo di carattere"), { target: { value: "Verdana" } });
    fireEvent.change(screen.getByLabelText("Dimensione carattere"), { target: { value: "22" } });
    unmount();
    render(composer);
    expect(screen.getByLabelText("Tipo di carattere")).toHaveValue("Verdana");
    expect(screen.getByRole("button", { name: /Corpo del messaggio/ })).toHaveStyle({ fontSize: "22px" });
    expect(onWrite).not.toHaveBeenCalled();
    expect(state.emails[0].revealedCharacters).toBe(0);
  });

  it("keeps the saved size when replacing the previous default typeface", () => {
    localStorage.setItem(STORAGE_KEYS.composerFont, JSON.stringify({ family: "Barlow", size: 22 }));
    render(
      <Composer state={createInitialState(1_000)} onWrite={vi.fn()} onSend={vi.fn()} onAutomaticSendingChange={vi.fn()} />,
    );
    expect(screen.getByLabelText("Tipo di carattere")).toHaveValue("Titillium Web");
    expect(screen.getByLabelText("Dimensione carattere")).toHaveValue("22");
  });

  it("shows only the remaining emails in the first school without revealing what comes next", () => {
    const initial = createInitialState(1_000);
    const draft = (sent: number, schools = 0) => <Composer
      state={{
        ...initial,
        network: { ...initial.network, schoolCount: schools },
        tutorial: { ...initial.tutorial, completedSceneIds: ["first-invitation"] },
        statistics: { ...initial.statistics, emailsSent: sent },
      }}
      onWrite={() => undefined} onSend={() => undefined} onAutomaticSendingChange={() => undefined}
    />;
    const { rerender } = render(draft(1));
    expect(screen.getByRole("status")).toHaveTextContent(/^Invia altre 2 email$/);
    rerender(draft(2));
    expect(screen.getByRole("status")).toHaveTextContent(/^Invia l'ultima email$/);
    rerender(draft(3));
    expect(screen.queryByRole("status")).toBeNull();
    rerender(draft(1, 1));
    expect(screen.queryByRole("status")).toBeNull();
  });

  it("shows the Redazione pace instead of the draft when emails fly out", () => {
    const initial = createInitialState(1_000);
    const sent = Array.from({ length: 20 }, (_, index) => ({
      ...initial.emails[0],
      id: `sent-${index}`,
      status: "sent" as const,
      sentAt: 55_000 + index * 250,
    }));
    const state = {
      ...initial,
      emails: [...sent, ...initial.emails],
      automation: { ...initial.automation, lastProcessedAt: 60_000 },
      collaborators: [{
        id: "writer",
        contactId: "writer-contact",
        displayName: "Giulia Ferrando",
        joinedAt: 1_000,
        forms: [],
        instructorForms: [],
        assignment: "writing" as const,
        rarity: "rare" as const,
      }],
    };

    render(
      <Composer state={state} onWrite={() => undefined} onSend={() => undefined} onAutomaticSendingChange={() => undefined} />,
    );

    expect(screen.getByText("La Redazione sta scrivendo")).toBeInTheDocument();
    expect(screen.getByText("240 email/min")).toBeInTheDocument();
  });

  it("distinguishes manual writing from automatic sending and names the available sector", () => {
    const state = createInitialState(1_000);
    state.unlocks.collaborators = true;
    const view = (social: boolean) => <Composer
      state={{ ...state, unlocks: { ...state.unlocks, social } }}
      onWrite={vi.fn()} onSend={vi.fn()} onAutomaticSendingChange={vi.fn()} />;
    const { rerender } = render(view(false));
    expect(screen.getByText(/Premi i tasti o tocca la bozza.*assegna un collaboratore a Redazione/)).toBeVisible();
    expect(screen.queryByText(/Digitazione in corso/)).toBeNull();
    rerender(view(true));
    expect(screen.getByText(/assegna un collaboratore a Social/)).toBeVisible();
  });

  it("says the Redazione is writing with the player below the rush pace", () => {
    const initial = createInitialState(1_000);
    const state = {
      ...initial,
      collaborators: [{
        id: "writer",
        contactId: "writer-contact",
        displayName: "Giulia Ferrando",
        joinedAt: 1_000,
        forms: [],
        instructorForms: [],
        assignment: "writing" as const,
        rarity: "rare" as const,
      }],
    };

    render(
      <Composer state={state} onWrite={() => undefined} onSend={() => undefined} onAutomaticSendingChange={() => undefined} />,
    );

    expect(screen.getByText("Digitazione in corso… · la Redazione scrive con te")).toBeInTheDocument();
  });

  it("shows the recipient rarity from the first active email", () => {
    const initial = createInitialState(1_000);
    const activeContact = initial.contacts[0];
    const state = {
      ...initial,
      contacts: initial.contacts.map((contact) =>
        contact.id === activeContact.id
          ? { ...contact, rarity: "rare" as const }
          : contact,
      ),
    };

    const { container } = render(
      <Composer
        state={state}
        onWrite={() => undefined} onSend={() => undefined}
        onAutomaticSendingChange={() => undefined}
      />,
    );

    const recipient = screen.getByText(new RegExp(activeContact.email));
    const mailHeader = container.querySelector<HTMLElement>(".mail-fields")!;
    expect(mailHeader).toHaveAttribute("data-tutorial-region", "composer-header");
    expect(mailHeader).toHaveAttribute("data-tutorial-target", "true");
    expect(recipient).toHaveClass(
      "rarity-address",
      "rarity-rare",
    );
    expect(recipient).toHaveAttribute("data-tutorial-region", "composer-recipient");
    expect(recipient).toHaveAttribute("data-tutorial-target", "true");
  });

  it("keeps the character count without a redundant email progress bar", () => {
    render(
      <Composer
        state={createInitialState(1_000)}
        onWrite={() => undefined} onSend={() => undefined}
        onAutomaticSendingChange={() => undefined}
      />,
    );

    expect(screen.queryByRole("progressbar", { name: /Costruzione email/ })).not.toBeInTheDocument();
    expect(screen.getByText(/0 \/ \d+ caratteri/)).toBeVisible();
    expect(screen.queryByText(/Email aziendale grezza/)).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Corpo del messaggio/ })).toHaveAttribute(
      "data-tutorial-region",
      "composer-body",
    );
  });

  it("shows whole numbers in the writing status without changing decimal game values", () => {
    const initial = createInitialState(1_000);
    const activeEmail = initial.emails[0];
    const revealedCharacters = 15.399999999999999;
    const writingPower = 2.2;
    const state = {
      ...initial,
      player: { ...initial.player, writingPower },
      emails: initial.emails.map((email) =>
        email.id === activeEmail.id
          ? { ...email, revealedCharacters }
          : email,
      ),
    };

    render(
      <Composer
        state={state}
        onWrite={() => undefined} onSend={() => undefined}
        onAutomaticSendingChange={() => undefined}
      />,
    );

    expect(screen.getByText(/15 \/ \d+ caratteri · 2 per input/)).toBeVisible();
    expect(state.emails[0].revealedCharacters).toBe(revealedCharacters);
    expect(state.player.writingPower).toBe(writingPower);
  });

  it("shows automatic sending enabled by default and lets the player disable it", () => {
    const onAutomaticSendingChange = vi.fn();

    render(
      <Composer
        state={createInitialState(1_000)}
        onWrite={() => undefined} onSend={() => undefined}
        onAutomaticSendingChange={onAutomaticSendingChange}
      />,
    );

    const toggle = screen.getByRole("checkbox", { name: "Invio automatico" });
    expect(toggle).toBeChecked();

    fireEvent.click(toggle);
    expect(onAutomaticSendingChange).toHaveBeenCalledWith(false);
  });

  it("uses the HTML source workspace for an active level 3 draft", () => {
    const initial = createInitialState(1_000, "Andrea Ungaro");
    const activeEmail = initial.emails[0];
    const body = EMAIL_TEMPLATES[0].body(
      initial.contacts[0].firstName,
      "Andrea Ungaro",
      3,
    );
    const state = {
      ...initial,
      emails: initial.emails.map((email) =>
        email.id === activeEmail.id
          ? {
              ...email,
              body,
              presentationLevel: 3 as const,
              revealedCharacters: 15,
            }
          : email,
      ),
    };

    render(
      <Composer
        state={state}
        onWrite={() => undefined} onSend={() => undefined}
        onAutomaticSendingChange={() => undefined}
      />,
    );

    expect(screen.getByLabelText("Composizione HTML dell'email")).toBeVisible();
    expect(screen.queryByLabelText("Tipo di carattere")).toBeNull();
    expect(screen.getByLabelText("Codice HTML scritto")).toHaveTextContent("<!doctype html>");
  });

  it("draws the email progress as a decorative line and exposes the email status", () => {
    const initial = createInitialState(1_000);
    const activeEmail = initial.emails[0];
    const state = {
      ...initial,
      emails: initial.emails.map((email) =>
        email.id === activeEmail.id ? { ...email, revealedCharacters: 10 } : email,
      ),
    };

    const { container } = render(
      <Composer state={state} onWrite={() => undefined} onSend={() => undefined} onAutomaticSendingChange={() => undefined} />,
    );

    const line = container.querySelector<HTMLElement>(".composer-progress")!;
    expect(line).toHaveAttribute("aria-hidden", "true");
    expect(parseFloat(line.style.width)).toBeGreaterThan(0);
    expect(parseFloat(line.style.width)).toBeLessThan(100);
    expect(container.querySelector(".composer")).toHaveAttribute("data-email-status", "writing");
  });
});
