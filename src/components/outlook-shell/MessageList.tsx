import { useMemo, useState } from "react";
import { useGameSelector } from "../../game/GameStateContext";
import { getInboxCategory, type InboxCategory } from "../../game/messages";
import { isGameAreaUnlocked } from "../../game/progression";
import { getCollaboratorsByContactId, getContactsById } from "../../game/runtimeIndexes";
import { ContactPortrait } from "../../features/people/ContactPortrait";
import {
  selectActiveContact,
  hasAutomaticWriter,
  selectActiveEmail,
  selectSentEmails,
  selectSentEmailStatus,
  selectVisibleInboxMessages,
  type SentEmailStatus,
} from "../../game/selectors";
import type { GameState, InboxMessage } from "../../game/types";
import { formatTime } from "../../shared/formatters";
import { getRarityClassName } from "../../shared/rarityPresentation";
import type { MailFolder } from "./FolderPane";
import { getGymMailRows, type MailItem } from "./gymMail";
import { SenderAvatar } from "./SenderAvatar";
import { Icon } from "../common/Icon";

function time(value: number) {
  return formatTime(value);
}

function statusClass(status: SentEmailStatus) {
  return status.toLocaleLowerCase("it-IT").replaceAll(" ", "-");
}

const SENT_EMAILS_PER_PAGE = 75;

function selectMessageListState(state: GameState): GameState {
  return state;
}

function getActiveDraftPresentation(state: GameState) {
  const email = selectActiveEmail(state);
  const contact = email ? getContactsById(state.contacts).get(email.contactId) : undefined;
  return {
    emailId: email?.id,
    subject: email?.subject,
    status: email?.status,
    writing: email?.status === "writing" && hasAutomaticWriter(state),
    createdAt: email?.createdAt,
    contactId: contact?.id,
    firstName: contact?.firstName,
    lastName: contact?.lastName,
    rarity: contact?.rarity,
    secretLegendaryId: contact?.secretLegendaryId,
  };
}

function haveSameInboxPresentation(left: GameState, right: GameState): boolean {
  if (left.messages !== right.messages) return false;
  if (
    isGameAreaUnlocked("tournaments", left) !==
    isGameAreaUnlocked("tournaments", right)
  ) return false;
  const previous = getActiveDraftPresentation(left);
  const current = getActiveDraftPresentation(right);
  return previous.emailId === current.emailId &&
    previous.subject === current.subject &&
    previous.status === current.status &&
    previous.writing === current.writing &&
    previous.createdAt === current.createdAt &&
    previous.contactId === current.contactId &&
    previous.firstName === current.firstName &&
    previous.lastName === current.lastName &&
    previous.rarity === current.rarity &&
    previous.secretLegendaryId === current.secretLegendaryId;
}

function haveSameSentPresentation(left: GameState, right: GameState): boolean {
  if (left.emails !== right.emails || left.appearancePurchases !== right.appearancePurchases ||
    left.collaborators !== right.collaborators) return false;
  if (left.contacts === right.contacts) return true;
  return left.contacts.length === right.contacts.length &&
    left.contacts.every((contact, index) => {
      const current = right.contacts[index];
      if (contact === current) return true;
      return contact.id === current.id &&
        contact.status === current.status &&
        contact.firstName === current.firstName &&
        contact.lastName === current.lastName &&
        contact.appearance === current.appearance &&
        (contact.forms === current.forms || (contact.forms.length === current.forms.length &&
          contact.forms.every((form, i) => form === current.forms[i]))) &&
        contact.gender === current.gender &&
        contact.specialProfileId === current.specialProfileId &&
        contact.rarity === current.rarity &&
        contact.secretLegendaryId === current.secretLegendaryId;
    });
}

function InboxRow({
  message,
  selected,
  onSelect,
}: {
  message: MailItem;
  selected: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      className={`message-row ${message.unread ? "unread" : "read"}${selected ? " selected" : ""}`}
      onClick={onSelect}
    >
      <span className="message-avatar" aria-hidden="true"><SenderAvatar message={message} /></span>
      <span className="message-copy">
        <span className="sr-only">{message.sender}: </span>
        <strong className="game-title">
          {message.subject}
          {(message.stackCount ?? 1) > 1 ? ` · ${message.stackCount} aggiornamenti` : ""}
        </strong>
        <small>{message.preview}</small>
      </span>
      {message.receivedAt !== undefined && <time>{time(message.receivedAt)}</time>}
    </button>
  );
}

export function MessageList({
  state: stateOverride,
  isPaused = false,
  folder,
  selectedMessageId,
  selectedSentEmailId,
  onSelectMessage,
  onSelectSentEmail,
}: {
  state?: GameState;
  isPaused?: boolean;
  folder: MailFolder;
  selectedMessageId: string | null;
  selectedSentEmailId: string | null;
  onSelectMessage: (id: string | null, options?: { keepListOpen: boolean }) => void;
  onSelectSentEmail: (id: string) => void;
}) {
  const state = useGameSelector(
    selectMessageListState,
    stateOverride,
    folder === "inbox" ? haveSameInboxPresentation : haveSameSentPresentation,
  );
  const [inboxCategory, setInboxCategory] = useState<InboxCategory>("focused");
  const [requestedSentPage, setRequestedSentPage] = useState(0);
  const activeEmail = selectActiveEmail(state);
  const activeContact = selectActiveContact(state);
  const [focusedMessages, otherMessages] = useMemo(() => {
    const focused: InboxMessage[] = [];
    const other: InboxMessage[] = [];
    for (const message of selectVisibleInboxMessages(state)) {
      (getInboxCategory(message) === "focused" ? focused : other).push(message);
    }
    return [focused, other];
  }, [state]);
  const visibleMessages = inboxCategory === "focused" ? focusedMessages : otherMessages;
  const focusedCount = focusedMessages.length + (activeEmail && activeContact ? 1 : 0);
  const gymMail = inboxCategory === "focused" ? getGymMailRows(focusedCount, selectedMessageId) : [];
  const sentEmails = useMemo(
    () => folder === "sent" ? selectSentEmails(state.emails) : [],
    [folder, state.emails],
  );
  const sentPageCount = Math.max(1, Math.ceil(sentEmails.length / SENT_EMAILS_PER_PAGE));
  const sentPage = Math.min(requestedSentPage, sentPageCount - 1);
  const visibleSentEmails = sentEmails.slice(
    sentPage * SENT_EMAILS_PER_PAGE,
    (sentPage + 1) * SENT_EMAILS_PER_PAGE,
  );

  const selectInboxCategory = (category: InboxCategory) => {
    setInboxCategory(category);
    onSelectMessage(null, { keepListOpen: true });
  };

  const renderInboxRow = (message: MailItem) => (
    <InboxRow
      message={message}
      selected={selectedMessageId === message.id}
      onSelect={() => onSelectMessage(message.id)}
      key={message.id}
    />
  );

  return (
    <section
      className="message-list"
      aria-label={folder === "inbox" ? "Posta in arrivo" : "Posta inviata"}
    >
      <div
        className="list-tabs"
        role={folder === "inbox" ? "tablist" : undefined}
        aria-label={folder === "inbox" ? "Priorità posta in arrivo" : undefined}
      >
        {folder === "inbox" ? (
          <>
            <button
              className={inboxCategory === "focused" ? "active" : undefined}
              type="button"
              role="tab"
              aria-selected={inboxCategory === "focused"}
              onClick={() => selectInboxCategory("focused")}
            >
              Evidenziata ({focusedCount})
            </button>
            <button
              className={inboxCategory === "other" ? "active" : undefined}
              type="button"
              role="tab"
              aria-selected={inboxCategory === "other"}
              onClick={() => selectInboxCategory("other")}
            >
              Altra ({otherMessages.length})
            </button>
          </>
        ) : <button className="active" type="button">Tutte</button>}
      </div>
      <div className="date-label">Oggi</div>
      {folder === "inbox" ? (
        <>
          {inboxCategory === "focused" && activeEmail && activeContact ? (
            <button
              type="button"
              className={selectedMessageId === null ? "message-row selected" : "message-row"}
              onClick={() => onSelectMessage(null)}
            >
              <span className="message-avatar is-draft" aria-hidden="true"><Icon name="send" /></span>
              <span className="message-copy">
                <strong className={`game-title rarity-name ${getRarityClassName(activeContact.rarity, Boolean(activeContact.secretLegendaryId))}`}>
                  Bozza per {activeContact.firstName} {activeContact.lastName}
                </strong>
                <small>{activeEmail.status === "readyToSend"
                    ? "Pronta per l’invio: premi Invia"
                    : !hasAutomaticWriter(state)
                      ? "Apri e scrivi la bozza"
                      : isPaused ? "Scrittura automatica in pausa" : "Scrittura automatica in corso"}</small>
              </span>
              <time>{time(activeEmail.createdAt)}</time>
            </button>
          ) : null}
          {visibleMessages.map(renderInboxRow)}
          {gymMail.length > 0 && <div className="date-label">Dalla palestra</div>}
          {gymMail.map(renderInboxRow)}
          {inboxCategory === "other" && otherMessages.length === 0 ? (
            <div className="mailbox-empty">
              <strong className="game-title">Nessuna notifica secondaria</strong>
              <span>Riepiloghi e cronaca vengono raccolti qui senza riempire la posta prioritaria.</span>
            </div>
          ) : null}
        </>
      ) : sentEmails.length > 0 ? (
        <>
        {visibleSentEmails.map((email) => {
          const contact = getContactsById(state.contacts).get(email.contactId);
          const status = selectSentEmailStatus(state, email);
          return (
            <button
              type="button"
              className={`message-row sent-row${selectedSentEmailId === email.id ? " selected" : ""}`}
              key={email.id}
              onClick={() => onSelectSentEmail(email.id)}
            >
              <span className="message-avatar is-sent" aria-hidden="true">
                {contact ? <ContactPortrait contact={contact} student={getCollaboratorsByContactId(state.collaborators).get(contact.id)}
                  owned={state.appearancePurchases} /> : "?"}
              </span>
              <span className="message-copy">
                <strong className={contact ? `game-title rarity-name ${getRarityClassName(contact.rarity, Boolean(contact.secretLegendaryId))}` : "game-title"}>
                  {contact?.firstName} {contact?.lastName}
                </strong>
                <span>{email.subject}</span>
                <small className={`sent-status ${statusClass(status)}`}>{status}</small>
              </span>
              <time>{email.sentAt ? time(email.sentAt) : ""}</time>
            </button>
          );
        })}
        {sentPageCount > 1 ? (
          <nav className="list-pagination" aria-label="Pagine posta inviata">
            <button
              type="button"
              disabled={sentPage === 0}
              onClick={() => setRequestedSentPage((current) => Math.max(0, current - 1))}
            >
              Precedente
            </button>
            <span>Pagina {sentPage + 1} di {sentPageCount}</span>
            <button
              type="button"
              disabled={sentPage === sentPageCount - 1}
              onClick={() => setRequestedSentPage((current) => Math.min(sentPageCount - 1, current + 1))}
            >
              Successiva
            </button>
          </nav>
        ) : null}
        </>
      ) : (
        <div className="mailbox-empty">
          <strong className="game-title">Nessuna email inviata</strong>
          <span>Le campagne completate appariranno in questa cartella.</span>
        </div>
      )}
    </section>
  );
}
