import { useEffect, useRef } from "react";
import { getNextEmailContact } from "../../game/emailFlow";
import type { Contact, GameState } from "../../game/types";
import { getPresentedRarityLabel } from "../../shared/rarityPresentation";

/**
 * La lista dei contatti da contattare: «Contatti» nella Posta non è più
 * una scorciatoia per il compositore ma apre questa lista, dove si sceglie
 * chi riceve la prossima email. Il contatto scelto va in cima alla coda e
 * resta lì finché la sua email non parte.
 */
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
    closeButtonRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  const waiting: Contact[] = state.contacts.filter(
    (contact) => contact.status === "available",
  );
  const writing = state.contacts.find((contact) => contact.status === "writing");
  const next = getNextEmailContact(state);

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
          {writing ? (
            <p className="contact-priority-writing">
              In scrittura ora: <strong>{writing.firstName} {writing.lastName}</strong>
            </p>
          ) : null}
          {waiting.length === 0 ? (
            <p>
              Nessun contatto in attesa. Le prossime fonti arrivano dalle attività esterne.
            </p>
          ) : (
            <>
              <p>
                Scegli chi riceve la prossima email: il contatto in cima alla lista
                è quello che parte per primo.
              </p>
              <ul>
                {waiting.map((contact) => {
                  const isNext = next?.id === contact.id;
                  return (
                    <li key={contact.id}>
                      <span className="contact-priority-name">
                        <strong>{contact.firstName} {contact.lastName}</strong>
                        <small>
                          {getPresentedRarityLabel(contact.rarity, Boolean(contact.secretLegendaryId))}
                        </small>
                      </span>
                      {isNext ? (
                        <span className="contact-priority-next">Prossima email</span>
                      ) : (
                        <button type="button" onClick={() => onPrioritize(contact.id)}>
                          Metti per primo
                        </button>
                      )}
                    </li>
                  );
                })}
              </ul>
            </>
          )}
        </div>
      </section>
    </div>
  );
}
