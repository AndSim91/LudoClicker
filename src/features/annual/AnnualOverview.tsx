import { CalendarDays, Coins, Funnel, Swords, UsersRound } from "lucide-react";

import type { AnnualYearData } from "../../game/annualReport";
import { getGameMonthName } from "../../game/calendar";
import { formatStat, formatWholeCurrency } from "../../shared/formatters";
import { CONTACT_SOURCE_LABELS } from "./annualLabels";

function MonthlyEnrollments({ data }: { data: AnnualYearData }) {
  const running = Math.max(0, data.enrolled - data.months.reduce((sum, item) => sum + item.enrolled, 0));
  const months = [...data.months, { month: data.now.month, enrolled: running }];
  const max = Math.max(1, ...months.map((item) => item.enrolled));
  return (
    <section className="review-panel">
      <h3><UsersRound />Nuovi iscritti</h3>
      <div className="review-chart">
        {months.map(({ month, enrolled }) => {
          const label = getGameMonthName(month);
          const current = month === data.now.month;
          return (
            <div className="review-month" key={month} aria-current={current ? "date" : undefined}
              title={`${label}${current ? " (in corso)" : ""} · ${formatStat(enrolled)}`}>
              <b>{formatStat(enrolled)}</b>
              <i style={{ height: `${100 * enrolled / max}%` }} />
              <abbr title={label}>{label.slice(0, 3)}</abbr>
            </div>
          );
        })}
      </div>
    </section>
  );
}

function Sources({ sources }: Pick<AnnualYearData, "sources">) {
  const rows = sources.map((row) => ({ ...row, rate: row.partial ? -1 : row.enrolled / row.total }))
    .sort((a, b) => b.rate - a.rate || b.total - a.total);
  return (
    <section className="review-panel">
      <h3><Funnel />Da contatto a iscritto</h3>
      {rows.length ? <>
        <table className="review-sources">
          <thead><tr><th>Fonte</th><th>Iscritti su contatti</th><th>%</th></tr></thead>
          <tbody>
            {rows.map(({ source, total, enrolled, rate, partial }) => {
              const percent = `${Math.round(rate * 100)}%`;
              return (
                <tr key={source}>
                  <th scope="row">{CONTACT_SOURCE_LABELS[source] ?? source}</th>
                  <td>
                    <div>
                      {partial ? "—" : formatStat(enrolled)} su {formatStat(total)}
                      {!partial && <span><i style={{ width: percent }} /></span>}
                    </div>
                  </td>
                  <td>{partial ? "—" : percent}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <p>Solo contatti arrivati in questo anno scolastico.
          {rows.some((row) => row.partial) && " Il trattino indica uno storico incompleto."}</p>
      </> : <p>Non sono ancora arrivati contatti in questo anno scolastico.</p>}
    </section>
  );
}

export function AnnualOverview({ data }: { data: AnnualYearData }) {
  const metrics = [
    { icon: UsersRound, label: "Nuovi iscritti", value: formatStat(data.enrolled) },
    { icon: Swords, label: "Prove svolte", value: formatStat(data.trials) },
    { icon: CalendarDays, label: "Eventi", value: formatStat(data.events) },
    { icon: Coins, label: "Entrate", value: formatWholeCurrency(data.earned) },
  ];
  return (
    <div className="review-overview">
      <div className="review-metrics">
        {metrics.map(({ icon: Icon, label, value }) => (
          <div key={label}><Icon /><span><b>{value}</b>{label}</span></div>
        ))}
      </div>
      <div className="review-panels">
        <MonthlyEnrollments data={data} />
        <Sources sources={data.sources} />
      </div>
    </div>
  );
}
