import { useEffect, useRef } from "react";
import { PersonName } from "../../features/people/PersonPresentation";
import { getEmailQueue } from "../../game/contactEmailPriority";
import { getPooledContactCount } from "../../game/historyArchive";
import { selectActiveContact, selectContactsAwaitingEmail } from "../../game/selectors";
import type { Contact, GameState } from "../../game/types";
import { getPresentedRarityLabel, getRarityClassName } from "../../shared/rarityPresentation";
import { formatExactNumber } from "./resourceFormatting";

function ContactLabel({ contact }: { contact: Contact }) {
  const secret = Boolean(contact.secretLegendaryId);
  return (
    <span className="contact-priority-name">
      <PersonName
        displayName={`${contact.firstName} ${contact.lastName}`}
        rarity={contact.rarity}
        secretLegendary={secret}
      />
      <small className={`rarity-name ${getRarityClassName(contact.rarity, secret)}`}>
        {getPresentedRarityLabel(contact.rarity, secret)}
      </small>
    </span>
  );
}

export function ContactPriorityDialog({
  state,
  onPrioritize,
  onClose,
}: {
  state: GameState;
  onPrioritize: (contactId: string) => void;
  onClose: () => void;
}) {
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    closeButtonRef.current?.focus({ preventScroll: true });

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  const total = selectContactsAwaitingEmail(state);
  const draft = selectActiveContact(state);
  // Il contatto resta in scrittura fino alla consegna, anche se la bozza successiva è già aperta.
  const sending = state.contacts.filter((contact) => contact.status === "writing" && contact.id !== draft?.id);
  const waiting = getEmailQueue(state);
  const pooled = getPooledContactCount(state);
  const queueSize = waiting.length + pooled;

  return (
    <div
      className="contact-priority-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        className="contact-priority-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="contact-priority-title"
      >
        <header>
          <div>
            <span>In attesa di email</span>
            <h2 id="contact-priority-title">Contatti · {formatExactNumber(total)}</h2>
          </div>
          <button ref={closeButtonRef} type="button" className="secondary" onClick={onClose}>
            Chiudi
          </button>
        </header>

        <div className="contact-priority-content">
          {draft && (
            <div className="contact-priority-row">
              <ContactLabel contact={draft} />
              <span className="contact-priority-next">Bozza in corso</span>
            </div>
          )}
          {sending.map((contact) => (
            <div className="contact-priority-row" key={contact.id}>
              <ContactLabel contact={contact} />
              <span className="contact-priority-next">In uscita</span>
            </div>
          ))}
          {queueSize === 0 ? (
            <p>{total > 0 ? "Nessun altro contatto in coda." : "Nessun contatto in attesa. Organizza un evento per trovarne altri."}</p>
          ) : (
            <>
              <h3 id="contact-queue-title">In coda · {formatExactNumber(queueSize)}</h3>
              {pooled > 0 && (
                <p>{pooled === 1
                  ? "Il nome dell’ultimo contatto apparirà al suo turno."
                  : `I nomi degli ultimi ${formatExactNumber(pooled)} contatti appariranno al loro turno.`}</p>
              )}
              {waiting.length > 1 && <p>Seleziona un nome per portarlo in cima alla coda.</p>}
              <ul aria-labelledby="contact-queue-title">
                {/* Il posto resta fermo durante il riordino, anche per il focus da tastiera. */}
                {waiting.map((contact, index) => (
                  <li key={index} aria-current={index === 0 ? "true" : undefined}>
                    {index === 0 ? (
                      <div className="contact-priority-row" aria-live="polite" aria-atomic="true">
                        <ContactLabel contact={contact} />
                        <span className="contact-priority-next">Prossima email</span>
                      </div>
                    ) : (
                      <button
                        type="button"
                        className="contact-priority-row"
                        onClick={() => onPrioritize(contact.id)}
                      >
                        <ContactLabel contact={contact} />
                        <span className="contact-priority-action">Metti per primo</span>
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      </section>
    </div>
  );
}
