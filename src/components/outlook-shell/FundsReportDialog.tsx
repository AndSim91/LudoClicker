import { ArrowDownLeft, ArrowUpRight, CalendarDays, ChevronDown, Wallet, X } from "lucide-react";
import { memo, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

import { getGameMonthName, getSchoolYear } from "../../game/calendar";
import { roundCurrency } from "../../game/economy";
import { FUNDS_MONTH_LIMIT, getFundsMonths, summarizeFunds, type FundsMonth } from "../../game/fundsReport";
import { useGameSelector } from "../../game/GameStateContext";
import type { GameState } from "../../game/types";
import { FundsBreakdown } from "./FundsBreakdown";
import { FundsAmount } from "./FundsAmount";
import { RecentExpenses } from "./RecentExpenses";
import "../../styles/funds-report.css";

const directions = { expenses: "Uscite", income: "Entrate" } as const;
type Direction = keyof typeof directions;

function total(values: FundsMonth[Direction]) {
  return roundCurrency(Object.values(values).reduce((sum, value) => sum + value, 0));
}

function monthLabel(month: number) {
  return `${getGameMonthName(month)} · Anno ${getSchoolYear(month)}`;
}

export const FundsReportDialog = memo(function FundsReportDialog({ state, onClose }: {
  state?: GameState;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const school = useGameSelector((game) => game.school, state, (a, b) =>
    a.currentMonth === b.currentMonth && a.euros === b.euros &&
    a.fundsMonths === b.fundsMonths && a.fundsHistory === b.fundsHistory);
  const [direction, setDirection] = useState<Direction>("expenses");
  const [period, setPeriod] = useState(-3);
  useLayoutEffect(() => {
    const element = dialog.current!;
    if (element.showModal) element.showModal();
    else element.setAttribute("open", "");
    return () => element.close?.();
  }, []);

  const months = getFundsMonths(school);
  const now = school.currentMonth;
  const first = Math.max(months[0]?.month ?? now, now - FUNDS_MONTH_LIMIT + 1);
  const count = now - first + 1;
  // Negative values follow the game clock. A selected calendar month stays fixed.
  const expired = period > 0 && (period < first || period > now);
  const selected = expired || (period === -FUNDS_MONTH_LIMIT && count <= 3) ? -3 : period;
  const start = selected > 0 ? selected : Math.max(first, now + selected + 1);
  const end = selected > 0 ? selected : now;
  const summary = summarizeFunds(months, start, end);
  const expenses = total(summary.expenses);
  const income = total(summary.income);
  const net = roundCurrency(income - expenses);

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
          <Wallet aria-hidden="true" size={22} />
          <h2 id="funds-title" aria-label="Bilancio della scuola">Bilancio<span> della scuola</span></h2>
          <div className="funds-available">
            Fondi disponibili<strong><FundsAmount amount={school.euros} compactAt={1e11} /></strong>
          </div>
          <button type="button" aria-label="Chiudi il bilancio" onClick={onClose}><X size={20} /></button>
        </header>
        <div className="funds-toolbar">
          <div role="group" aria-label="Categorie da mostrare">
            {(Object.keys(directions) as Direction[]).map(key => (
              <button type="button" key={key} aria-pressed={key === direction} onClick={() => setDirection(key)}>
                {directions[key]}
              </button>
            ))}
          </div>
          <label className="funds-period">
            <CalendarDays size={16} aria-hidden="true" />
            <select aria-label="Periodo del bilancio" value={selected} onChange={event => setPeriod(Number(event.target.value))}>
              <option value={-3}>{count === 1 ? "Mese in corso" : `Ultimi ${Math.min(count, 3)} mesi`}</option>
              {count > 3 && <option value={-FUNDS_MONTH_LIMIT}>Ultimi {count} mesi</option>}
              {count > 1 && Array.from({ length: count }, (_, i) => (
                <option key={now - i} value={now - i}>{monthLabel(now - i)}</option>
              ))}
            </select>
            <ChevronDown size={16} aria-hidden="true" />
          </label>
        </div>
        <div className="funds-totals" role="group" aria-label="Totali del periodo">
          <div className="is-expense">
            <span><ArrowUpRight size={15} />Uscite</span>
            <strong><FundsAmount amount={expenses} compactAt={10_000} /></strong>
          </div>
          <div className="is-income">
            <span><ArrowDownLeft size={15} />Entrate</span>
            <strong><FundsAmount amount={income} compactAt={10_000} /></strong>
          </div>
          <div className={net < 0 ? "is-expense" : net > 0 ? "is-income" : ""}>
            <span>Differenza</span>
            <strong><FundsAmount amount={net} signed compactAt={10_000} /></strong>
          </div>
        </div>
        {summary.partial && <p className="funds-warning">Dati parziali per {monthLabel(start)}.</p>}
        <div className="funds-details" key={direction + selected}>
          <FundsBreakdown direction={direction} summary={summary}
            total={direction === "expenses" ? expenses : income} />
          {direction === "expenses" && expenses > 0 && (
            <RecentExpenses history={school.fundsHistory} start={start} end={end} />
          )}
          <p className="funds-estimate">La stima mensile indica le entrate prima delle spese. Le quote arrivano a fine mese e i corsi si pagano all’avvio.</p>
        </div>
      </div>
    </dialog>,
    document.body,
  );
});
