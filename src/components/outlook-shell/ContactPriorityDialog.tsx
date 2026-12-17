import { useEffect, useRef } from "react";
import { PersonName } from "../../features/people/PersonPresentation";
import { getEmailQueue } from "../../game/contactEmailPriority";
import type { Contact, GameState } from "../../game/types";
import { getPresentedRarityLabel, getRarityClassName } from "../../shared/rarityPresentation";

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

  const waiting = getEmailQueue(state);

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
            <span>Posta in arrivo</span>
            <h2 id="contact-priority-title">Contatti da contattare</h2>
          </div>
          <button ref={closeButtonRef} type="button" className="secondary" onClick={onClose}>
            Chiudi
          </button>
        </header>

        <div className="contact-priority-content">
          {waiting.length === 0 ? (
            <p>
              Nessun contatto in attesa. Le prossime fonti arrivano dalle attività esterne.
            </p>
          ) : (
            <>
              <p>
                Clicca su un nome per portarlo in cima alla coda. La bozza in corso resta invariata.
              </p>
              <ul>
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
