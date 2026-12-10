import { useEffect, useRef } from "react";
import { Icon } from "../../components/common/Icon";

/**
 * Conferma dell'azzeramento partita: una vera finestra modale, non un
 * secondo clic sullo stesso pulsante. «Azzera definitivamente» cancella
 * tutti i progressi; «Annulla» (o Esc, o un clic sullo sfondo) chiude
 * la finestra senza fare nulla.
 */
export function ResetGameDialog({
  onClose,
  onConfirm,
}: {
  onClose: () => void;
  onConfirm: () => void;
}) {
  const cancelButtonRef = useRef<HTMLButtonElement>(null);
  const confirmButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    cancelButtonRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key !== "Tab") return;

      if (event.shiftKey && document.activeElement === cancelButtonRef.current) {
        event.preventDefault();
        confirmButtonRef.current?.focus();
      } else if (!event.shiftKey && document.activeElement === confirmButtonRef.current) {
        event.preventDefault();
        cancelButtonRef.current?.focus();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  return (
    <div
      className="reset-game-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        className="reset-game-dialog"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="reset-game-title"
        aria-describedby="reset-game-description"
      >
        <header>
          <span className="reset-game-icon" aria-hidden="true">
            <Icon name="close" />
          </span>
          <div>
            <span>Conferma richiesta</span>
            <h2 id="reset-game-title">Azzera la partita?</h2>
          </div>
        </header>

        <div className="reset-game-content">
          <p id="reset-game-description">
            Questa azione cancella <strong>tutti i progressi</strong> della partita
            e ricomincia da zero.
          </p>
          <p className="reset-game-warning">
            L&apos;azione non può essere annullata
          </p>
        </div>

        <footer>
          <button
            ref={cancelButtonRef}
            type="button"
            className="secondary"
            onClick={onClose}
          >
            Annulla
          </button>
          <button
            ref={confirmButtonRef}
            type="button"
            className="danger"
            onClick={onConfirm}
          >
            Azzera definitivamente
          </button>
        </footer>
      </section>
    </div>
  );
}
