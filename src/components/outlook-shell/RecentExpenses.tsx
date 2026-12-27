import { getGameMonthName } from "../../game/calendar";
import { roundCurrency } from "../../game/economy";
import type { FundsMovement } from "../../game/types";
import { FundsAmount } from "./FundsAmount";

function lastExpenses(history: FundsMovement[], start: number, end: number) {
  const rows: (FundsMovement & { count: number })[] = [];
  let previousRepair = false;
  for (let i = history.length - 1; i >= 0; i--) {
    const entry = history[i];
    const repair = !!entry.automatic && entry.amount < 0 && entry.label.startsWith("Riparazione ·");
    const last = rows.at(-1);
    // Solo riparazioni automatiche consecutive dello stesso mese.
    if (repair && previousRepair && last?.month === entry.month) {
      last.amount = roundCurrency(last.amount + entry.amount);
      last.count++;
      continue;
    }
    previousRepair = false;
    if (entry.amount >= 0 || entry.month < start || entry.month > end) continue;
    if (rows.length === 5) break;
    rows.push({ ...entry, count: 1 });
    previousRepair = repair;
  }
  return rows;
}

export function RecentExpenses({ history, start, end }: {
  history?: FundsMovement[];
  start: number;
  end: number;
}) {
  const rows = lastExpenses(history ?? [], start, end);
  if (!rows.length) return null;
  return (
    <section className="recent-expenses" aria-label="Ultime uscite">
      <h3>Ultime uscite</h3>
      {rows.map(({ month, label, amount, automatic, count }, index) => (
        <div key={index}>
          <div>
            <small>{getGameMonthName(month)}{automatic && <b>Automatica</b>}</small>
            {count > 1 ? `${count} riparazioni` : label}
          </div>
          <strong><FundsAmount amount={amount} /></strong>
        </div>
      ))}
    </section>
  );
}
