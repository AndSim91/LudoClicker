import { ArrowDownLeft, ArrowUpRight, Wallet, X } from "lucide-react";
import { memo, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

import { getGameMonthName, getSchoolYear } from "../../game/calendar";
import { FUNDS_HISTORY_LIMIT } from "../../game/fundsHistory";
import { useGameSelector } from "../../game/GameStateContext";
import type { FundsMovement, GameState } from "../../game/types";
import { formatExactCurrency as money } from "./resourceFormatting";
import "../../styles/funds-history.css";

const filters = {
  Tutti: () => true,
  Entrate: (entry: FundsMovement) => entry.amount > 0,
  Uscite: (entry: FundsMovement) => entry.amount < 0,
  Automazioni: (entry: FundsMovement) => entry.automatic,
};
type Filter = keyof typeof filters;
const filterNames = Object.keys(filters) as Filter[];

function monthLabel(month: number) {
  return `${getGameMonthName(month)} · Anno ${getSchoolYear(month)}`;
}

function signedMoney(value: number) {
  return (value > 0 ? "+" : value < 0 ? "−" : "") + money(Math.abs(value));
}

const Movement = memo(function Movement({ entry }: { entry: FundsMovement }) {
  const income = entry.amount > 0;
  const Icon = income ? ArrowDownLeft : ArrowUpRight;
  return (
    <li className={income ? "is-income" : "is-expense"}>
      <Icon aria-hidden="true" size={18} />
      <div>
        <strong>{entry.label}</strong>
        <small>{monthLabel(entry.month)}{entry.automatic && <> <span>Automatico</span></>}</small>
      </div>
      <div className="funds-amount">
        <strong>{signedMoney(entry.amount)}</strong>
        <small>Saldo {money(entry.balance)}</small>
      </div>
    </li>
  );
});

export const FundsHistoryDialog = memo(function FundsHistoryDialog({ state, onClose }: {
  state?: GameState;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const school = useGameSelector((game) => game.school, state);
  const [filter, setFilter] = useState<Filter>("Tutti");
  const [selectedMonth, setSelectedMonth] = useState(0);
  useLayoutEffect(() => {
    const element = dialog.current!;
    if (element.showModal) element.showModal();
    else element.setAttribute("open", "");
    return () => element.close?.();
  }, []);

  const history = school.fundsHistory ?? [];
  const oldest = history[0];
  const months = [...new Set(history.map((entry) => entry.month))].reverse();
  const month = months.includes(selectedMonth) ? selectedMonth : 0;
  const period = month ? history.filter((entry) => entry.month === month) : history;
  const first = period[0];
  const opening = first ? first.balance - first.amount : school.euros;
  const closed = month > 0 && month < school.currentMonth;
  const balance = closed ? period.at(-1)!.balance : school.euros;
  const incoming = period.reduce((sum, entry) => sum + Math.max(0, entry.amount), 0);
  const outgoing = period.reduce((sum, entry) => sum + Math.min(0, entry.amount), 0);
  const visible = period.filter(filters[filter]).reverse();

  return createPortal(
    <dialog
      className="funds-dialog"
      ref={dialog}
      aria-labelledby="funds-title"
      onCancel={(event) => { event.preventDefault(); onClose(); }}
      onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}
    >
      <div className="funds-sheet">
        <header>
          <Wallet aria-hidden="true" size={24} />
          <h2 id="funds-title">Storico dei fondi</h2>
          <button type="button" aria-label="Chiudi lo storico" onClick={onClose}><X size={20} /></button>
        </header>
        <div className="funds-period">
          <div>
            <small>{closed ? "Saldo a fine mese" : "Saldo attuale"}</small>
            <strong>{money(balance)}</strong>
          </div>
          <select aria-label="Periodo dei movimenti" value={month} onChange={(event) => setSelectedMonth(Number(event.target.value))}>
            <option value={0}>Tutti i mesi</option>
            {months.map((value) => <option key={value} value={value}>{monthLabel(value)}</option>)}
          </select>
        </div>
        <div className="funds-totals" aria-label="Totali del periodo selezionato">
          <span title="Fondi disponibili prima del primo movimento del periodo selezionato">Saldo di apertura <b>{money(opening)}</b></span>
          <span className="is-income">Entrate <b>{signedMoney(incoming)}</b></span>
          <span className="is-expense">Uscite <b>{signedMoney(outgoing)}</b></span>
        </div>
        <div className="funds-filters" role="group" aria-label="Filtra movimenti">
          {filterNames.map((name) => (
            <button type="button" key={name} aria-pressed={filter === name} onClick={() => setFilter(name)}>
              {name}
            </button>
          ))}
        </div>
        {visible.length ? (
          <ol key={month + filter} tabIndex={0} aria-label="Movimenti dal più recente">
            {visible.map((entry, index) => (
              <Movement key={visible.length - index} entry={entry} />
            ))}
          </ol>
        ) : (
          <p className="funds-empty">{history.length
            ? "Nessun movimento per questo filtro."
            : "Qui vedrai le prossime entrate e uscite della scuola."}</p>
        )}
        <footer>
          <span>
            {oldest && <>Primo movimento disponibile · <b>{monthLabel(oldest.month)}</b>. </>}
            {history.length === FUNDS_HISTORY_LIMIT
              ? `Restano gli ultimi ${FUNDS_HISTORY_LIMIT} movimenti della scuola. Il primo mese può essere parziale.`
              : `Fino a ${FUNDS_HISTORY_LIMIT} movimenti della scuola attuale. Le operazioni precedenti all’attivazione del registro non sono disponibili.`}
          </span>
          <span aria-live="polite">{visible.length} di {period.length}</span>
        </footer>
      </div>
    </dialog>,
    document.body,
  );
});
