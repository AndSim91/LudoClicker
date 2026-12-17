import { useEffect, useRef } from "react";
import { PersonName } from "../../features/people/PersonPresentation";
import { getNextEmailContact } from "../../game/emailFlow";
import type { Contact, GameState } from "../../game/types";
import { getPresentedRarityLabel, getRarityClassName } from "../../shared/rarityPresentation";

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
  const dialogRef = useRef<HTMLElement>(null);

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
  const nextIndex = waiting.findIndex((contact) => contact.id === next?.id);
  if (nextIndex > 0) waiting.unshift(...waiting.splice(nextIndex, 1));

  return (
    <div
      className="contact-priority-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        ref={dialogRef}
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
              In scrittura ora:{" "}
              <PersonName
                displayName={`${writing.firstName} ${writing.lastName}`}
                rarity={writing.rarity}
                secretLegendary={Boolean(writing.secretLegendaryId)}
              />
            </p>
          ) : null}
          {waiting.length === 0 ? (
            <p>
              Nessun contatto in attesa. Le prossime fonti arrivano dalle attività esterne.
            </p>
          ) : (
            <>
              <p>
                Il primo della lista riceverà la prossima email. La bozza attuale resta invariata.
              </p>
              <ul>
                {waiting.map((contact) => {
                  const isNext = next?.id === contact.id;
                  const secret = Boolean(contact.secretLegendaryId);
                  return (
                    <li key={contact.id} aria-current={isNext ? "true" : undefined}>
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
                      {isNext ? (
                        <span className="contact-priority-next">Prossima email</span>
                      ) : (
                        <button type="button" onClick={() => {
                          onPrioritize(contact.id);
                          closeButtonRef.current?.focus();
                          if (dialogRef.current) dialogRef.current.scrollTop = 0;
                        }}>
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
