import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { memo, Profiler, type PropsWithChildren } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { GAME_CONFIG } from "../../game/config";
import { createInitialState } from "../../game/engine";
import {
  GameStateStoreProvider,
  useGameStateStore,
} from "../../game/GameStateContext";
import type { CampaignEmail, GameState, InboxMessage } from "../../game/types";
import { MessageList } from "./MessageList";

afterEach(cleanup);

const StableMessageList = memo(MessageList);

function StableStoreHarness({
  state,
  children,
}: PropsWithChildren<{ state: GameState }>) {
  const store = useGameStateStore(state);
  return <GameStateStoreProvider value={store}>{children}</GameStateStoreProvider>;
}

function message(
  id: string,
  subject: string,
  category: InboxMessage["category"],
): InboxMessage {
  return {
    id,
    sender: "Ordine delle Onde",
    subject,
    preview: `Anteprima ${subject}`,
    receivedAt: 2_000,
    tone: "system",
    unread: true,
    category,
  };
}

describe("MessageList", () => {
  it("fills only short focused lists with read-only gym mail outside the inbox count", () => {
    const state = createInitialState(1_000, "Giulia");
    const onSelectMessage = vi.fn();
    const list = (messages: InboxMessage[], selectedMessageId: string | null = null) => (
      <MessageList
        state={{ ...state, messages }}
        folder="inbox"
        selectedMessageId={selectedMessageId}
        selectedSentEmailId={null}
        onSelectMessage={onSelectMessage}
        onSelectSentEmail={vi.fn()}
      />
    );
    const { rerender } = render(list(state.messages));
    expect(screen.getByRole("tab", { name: "Evidenziata (2)" })).toBeVisible();
    const note = screen.getByRole("button", { name: /Un guanto cerca casa/ });
    expect(note).toHaveClass("read");
    expect(note.querySelector(".message-avatar")).toHaveTextContent("S");
    expect(screen.getByRole("button", { name: /Foto di gruppo/ })
      .querySelector('.message-avatar [data-gender="female"]')).toBeInTheDocument();
    fireEvent.click(note);
    expect(onSelectMessage).toHaveBeenCalledWith("gym-glove");
    const full = [...state.messages, ...["a", "b", "c"].map((id) => message(id, id, "focused"))];
    rerender(list(full, "gym-glove"));
    expect(screen.getByText("Un guanto cerca casa")).toBeVisible();
    expect(screen.queryByText("Foto di gruppo")).toBeNull();
    rerender(list(full));
    expect(screen.queryByText("Dalla palestra")).toBeNull();
    expect(state.messages).toHaveLength(1);
  });

  it("keeps sent-mail rendering bounded and provides access to the full archive", () => {
    const initial = createInitialState(1_000, "Andrea Ungaro");
    const contact = initial.contacts[0];
    const emails: CampaignEmail[] = Array.from({ length: 160 }, (_, index) => ({
      id: `sent-${index}`,
      contactId: contact.id,
      templateId: "default",
      subject: `Archivio ${index}`,
      body: "Corpo",
      revealedCharacters: 5,
      createdAt: index,
      sentAt: index + 1,
      presentationLevel: 0,
      status: "sent",
    }));
    const onSelectSentEmail = vi.fn();

    render(
      <MessageList
        state={{ ...initial, emails }}
        folder="sent"
        selectedMessageId={null}
        selectedSentEmailId={null}
        onSelectMessage={vi.fn()}
        onSelectSentEmail={onSelectSentEmail}
      />,
    );

    const archive = screen.getByRole("region", { name: "Posta inviata" });
    expect(archive.querySelectorAll(".sent-row")).toHaveLength(75);
    expect(archive.querySelectorAll(".message-avatar .athlete-portrait")).toHaveLength(75);
    expect(screen.getByText("Archivio 159")).toBeVisible();
    expect(screen.getByText("Pagina 1 di 3")).toBeVisible();

    fireEvent.click(screen.getByRole("button", { name: "Successiva" }));

    expect(archive.querySelectorAll(".sent-row")).toHaveLength(75);
    expect(screen.queryByText("Archivio 159")).not.toBeInTheDocument();
    expect(screen.getByText("Archivio 84")).toBeVisible();

    fireEvent.click(screen.getByRole("button", { name: "Successiva" }));

    expect(archive.querySelectorAll(".sent-row")).toHaveLength(10);
    fireEvent.click(screen.getByRole("button", { name: /Archivio 0/ }));
    expect(onSelectSentEmail).toHaveBeenCalledWith("sent-0");
  });

  it("keeps operational mail focused and moves secondary notifications to Other", () => {
    const initial = createInitialState(1_000, "Andrea Ungaro");
    const state = {
      ...initial,
      messages: [
        message("achievement", "Traguardo: Prima email inviata", "other"),
        message("member", "Primo iscritto registrato", "focused"),
        ...initial.messages,
      ],
    };
    const onSelectMessage = vi.fn();

    render(
      <MessageList
        state={state}
        folder="inbox"
        selectedMessageId={null}
        selectedSentEmailId={null}
        onSelectMessage={onSelectMessage}
        onSelectSentEmail={vi.fn()}
      />,
    );

    expect(screen.getByRole("tab", { name: "Evidenziata (3)" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(screen.getByText("Primo iscritto registrato")).toBeVisible();
    expect(screen.queryByText("Traguardo: Prima email inviata")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("tab", { name: "Altra (1)" }));

    expect(screen.getByText("Traguardo: Prima email inviata")).toBeVisible();
    expect(screen.queryByText("Primo iscritto registrato")).not.toBeInTheDocument();
    expect(screen.queryByText(/Bozza per/)).not.toBeInTheDocument();
    expect(onSelectMessage).toHaveBeenCalledWith(null, { keepListOpen: true });
  });

  it("classifies legacy achievements as secondary notifications", () => {
    const initial = createInitialState(1_000, "Andrea Ungaro");
    const legacyAchievement = message(
      "legacy-achievement",
      "Traguardo: Primo evento completato",
      undefined,
    );

    render(
      <MessageList
        state={{ ...initial, messages: [legacyAchievement] }}
        folder="inbox"
        selectedMessageId={null}
        selectedSentEmailId={null}
        onSelectMessage={vi.fn()}
        onSelectSentEmail={vi.fn()}
      />,
    );

    expect(screen.getByRole("tab", { name: "Altra (1)" })).toBeVisible();
  });

  it("hides tournament notifications until tournaments are unlocked", () => {
    const initial = createInitialState(1_000, "Andrea Ungaro");
    const tournamentMessage: InboxMessage = {
      ...message("tournament", "Torneo Scolastico non disputato", "focused"),
      threadKey: "tournaments",
    };
    const { rerender } = render(
      <MessageList
        state={{ ...initial, messages: [tournamentMessage, ...initial.messages] }}
        folder="inbox"
        selectedMessageId={null}
        selectedSentEmailId={null}
        onSelectMessage={vi.fn()}
        onSelectSentEmail={vi.fn()}
      />,
    );

    expect(screen.queryByText(tournamentMessage.subject)).not.toBeInTheDocument();

    rerender(
      <MessageList
        state={{
          ...initial,
          school: {
            ...initial.school,
            activeMembers: GAME_CONFIG.formsUnlockMembers,
            fame: GAME_CONFIG.formsUnlockMembers,
          },
          unlocks: { ...initial.unlocks, forms: true, tournaments: true },
          messages: [tournamentMessage, ...initial.messages],
        }}
        folder="inbox"
        selectedMessageId={null}
        selectedSentEmailId={null}
        onSelectMessage={vi.fn()}
        onSelectSentEmail={vi.fn()}
      />,
    );

    expect(screen.getByText(tournamentMessage.subject)).toBeVisible();
  });

  it("does not render the large sent archive again for irrelevant contact updates", () => {
    const initial = createInitialState(1_000, "Andrea Ungaro");
    const onRender = vi.fn();
    const child = (
      <Profiler id="sent-list" onRender={onRender}>
        <StableMessageList
          folder="sent"
          selectedMessageId={null}
          selectedSentEmailId={null}
          onSelectMessage={vi.fn()}
          onSelectSentEmail={vi.fn()}
        />
      </Profiler>
    );
    const view = render(<StableStoreHarness state={initial}>{child}</StableStoreHarness>);
    expect(onRender).toHaveBeenCalledTimes(1);

    const recreatedContacts: GameState = {
      ...initial,
      contacts: initial.contacts.map((contact) => ({
        ...contact,
        forms: [...contact.forms],
      })),
    };
    view.rerender(
      <StableStoreHarness state={recreatedContacts}>{child}</StableStoreHarness>,
    );
    expect(onRender).toHaveBeenCalledTimes(1);

    view.rerender(
      <StableStoreHarness
        state={{
          ...recreatedContacts,
          contacts: recreatedContacts.contacts.map((contact, index) =>
            index === 0 ? { ...contact, status: "lost" } : contact
          ),
        }}
      >
        {child}
      </StableStoreHarness>,
    );
    expect(onRender).toHaveBeenCalledTimes(2);
  });
});
