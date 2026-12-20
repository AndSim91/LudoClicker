import { usePhoneBack } from "../../shared/usePhoneBack";
import { useEffect, useMemo, useRef } from "react";
import { Icon } from "../../components/common/Icon";
import type { UpgradeLevels } from "../../game/types";
import type { getBuyAllPreview } from "../../game/upgradeFlow";
import { formatCurrency } from "../../shared/formatters";
import { getBuyAllBenefits } from "./buyAllBenefits";

const VISIBLE_BENEFITS = 4;

function BenefitList({ items }: { items: ReturnType<typeof getBuyAllBenefits> }) {
  return (
    <ul>
      {items.map(({ label, value }) => (
        <li key={label}><span>{label}</span> <b>{value}</b></li>
      ))}
    </ul>
  );
}

/**
 * Conferma di «Compra tutto»: il pulsante da solo spenderebbe quasi tutti i
 * fondi in un clic, quindi il totale e il resto si vedono qui prima di
 * comprare. «Annulla» (o Esc, o un clic sullo sfondo) chiude senza fare nulla.
 */
export function BuyAllDialog({
  plan: { count, total, levels },
  currentLevels,
  schoolCount,
  note,
  remaining,
  onClose,
  onConfirm,
}: {
  plan: ReturnType<typeof getBuyAllPreview>;
  currentLevels: UpgradeLevels;
  schoolCount: number;
  note: string;
  remaining: number;
  onClose: () => void;
  onConfirm: () => void;
}) {
  usePhoneBack(true, onClose);
  const benefits = useMemo(
    () => getBuyAllBenefits(currentLevels, levels, schoolCount),
    [currentLevels, levels, schoolCount],
  );
  const extra = benefits.slice(VISIBLE_BENEFITS);
  const moreRef = useRef<HTMLElement>(null);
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

      const first = moreRef.current ?? cancelButtonRef.current;
      const last = confirmButtonRef.current?.disabled ? cancelButtonRef.current : confirmButtonRef.current;
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first?.focus();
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
        aria-describedby={benefits.length ? "buy-all-description buy-all-benefits" : "buy-all-description"}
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
          {benefits.length > 0 && (
            <section className="buy-all-benefits" aria-labelledby="buy-all-benefits-title">
              <div id="buy-all-benefits">
                <h3 id="buy-all-benefits-title">Cosa ottieni</h3>
                <BenefitList items={benefits.slice(0, VISIBLE_BENEFITS)} />
              </div>
              {extra.length > 0 && (
                <details>
                  <summary ref={moreRef}>
                    {extra.length === 1 ? "Un altro bonus" : `Altri ${extra.length} bonus`}
                  </summary>
                  <BenefitList items={extra} />
                </details>
              )}
            </section>
          )}
          <p className="buy-all-warning">{note}</p>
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
            disabled={count === 0}
            onClick={onConfirm}
          >
            Compra {count} {count === 1 ? "livello" : "livelli"}
          </button>
        </footer>
      </section>
    </div>
  );
}
