import { usePhoneBack } from "../../shared/usePhoneBack";
import { useEffect, useRef, type ReactNode } from "react";
import { Icon } from "../../components/common/Icon";

export function GameDataDialog({
  title,
  children,
  warning,
  confirmLabel,
  onClose,
  onConfirm,
}: {
  title: string;
  children: ReactNode;
  warning: string;
  confirmLabel: string;
  onClose: () => void;
  onConfirm: () => void;
}) {
  usePhoneBack(true, onClose);
  const cancelButtonRef = useRef<HTMLButtonElement>(null);
  const confirmButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const previousFocus = document.activeElement;
    cancelButtonRef.current?.focus();
    return () => {
      if (previousFocus instanceof HTMLElement) previousFocus.focus();
    };
  }, []);

  useEffect(() => {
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
      className="game-data-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        className="game-data-dialog"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="game-data-title"
        aria-describedby="game-data-description game-data-warning"
      >
        <header>
          <span className="game-data-icon" aria-hidden="true">
            <Icon name="warning" />
          </span>
          <div>
            <span>Conferma richiesta</span>
            <h2 id="game-data-title">{title}</h2>
          </div>
        </header>

        <div className="game-data-content">
          <p id="game-data-description">{children}</p>
          <p id="game-data-warning" className="game-data-warning">{warning}</p>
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
            {confirmLabel}
          </button>
        </footer>
      </section>
    </div>
  );
}
