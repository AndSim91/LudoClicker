import { useEffect, useRef } from "react";
import { Icon } from "../../components/common/Icon";
import { formatCurrency } from "../../shared/formatters";

/**
 * Conferma di «Compra tutto»: il pulsante da solo spenderebbe quasi tutti i
 * fondi in un clic, quindi il totale e il resto si vedono qui prima di
 * comprare. «Annulla» (o Esc, o un clic sullo sfondo) chiude senza fare nulla.
 */
export function BuyAllDialog({
  count,
  total,
  remaining,
  onClose,
  onConfirm,
}: {
  count: number;
  total: number;
  remaining: number;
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
      className="buy-all-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        className="buy-all-dialog"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="buy-all-title"
        aria-describedby="buy-all-description"
      >
        <header>
          <span className="buy-all-icon" aria-hidden="true">
            <Icon name="spark" />
          </span>
          <div>
            <span>Conferma richiesta</span>
            <h2 id="buy-all-title">Comprare tutto?</h2>
          </div>
        </header>

        <div className="buy-all-content">
          <p id="buy-all-description">
            Compra <strong>{count} {count === 1 ? "livello" : "livelli"}</strong> per{" "}
            <strong>{formatCurrency(total)}</strong>. Restano{" "}
            <strong>{formatCurrency(remaining)}</strong>.
          </p>
          <p className="buy-all-warning">
            Dal più economico in su, finché i fondi bastano. I percorsi segreti restano a te.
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
            className="primary"
            onClick={onConfirm}
          >
            Compra {count} {count === 1 ? "livello" : "livelli"}
          </button>
        </footer>
      </section>
    </div>
  );
}
