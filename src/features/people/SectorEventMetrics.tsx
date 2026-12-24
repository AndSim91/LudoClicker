import { formatCompactNumber } from "../../components/outlook-shell/resourceFormatting";
import { getBusyEventCollaboratorIds, getRunningAcquisitionEvents } from "../../game/runtimeIndexes";
import type { GameState } from "../../game/types";
import { formatStat } from "../../shared/formatters";

const MAX_TIMED_EVENTS = 5;

function eventSummary(events: GameState["acquisitionEvents"], now: number) {
  const running = getRunningAcquisitionEvents(events);
  let count = 0;
  for (const event of running) if (event.collaboratorId) count++;
  if (!count || count > MAX_TIMED_EVENTS) return { count };

  let progress = 0;
  for (const event of running) {
    if (!event.collaboratorId) continue;
    const duration = event.resolvesAt - event.startedAt;
    progress += duration <= 0 ? 1 : Math.max(0, Math.min(1, (now - event.startedAt) / duration));
  }
  return { count, fraction: progress / count };
}

type EventData = {
  events: GameState["acquisitionEvents"];
  contacts: GameState["monthlyEventContacts"];
};

function monthlyAverage(contacts: EventData["contacts"]) {
  const recent = contacts?.recent;
  return recent?.length ? recent.reduce((sum, n) => sum + n, 0) / recent.length : undefined;
}

export function SectorEventBadge({ events, contacts, idle }: EventData & { idle: boolean }) {
  const average = monthlyAverage(contacts);
  let status: string;
  if (average !== undefined) {
    status = `Media ${formatCompactNumber(average)} ${average === 1 ? "contatto" : "contatti"}`;
  } else if (contacts?.total) {
    status = "Media a fine mese";
  } else {
    const running = getBusyEventCollaboratorIds(events).size;
    status = running ? `${formatStat(running)} in corso` : idle ? "Nessun addetto" : "In attesa";
  }
  return <span className="sector-scene-chip is-teal">{status}</span>;
}

export function SectorEventMetrics({ events, contacts, now, paused }: EventData & {
  now: number;
  paused: boolean;
}) {
  const { count, fraction } = eventSummary(events, now);
  const continuous = count > MAX_TIMED_EVENTS;
  const percent = fraction === undefined ? undefined : Math.round(fraction * 100);
  const { total = 0, recent = [] } = contacts ?? {};
  const average = monthlyAverage(contacts) ?? 0;
  const comparison = recent.length
    ? `Media ${recent.length === 1 ? "dell’ultimo mese" : `degli ultimi ${recent.length} mesi`} · ${formatStat(average)} contatti`
    : "La media sarà disponibile a fine mese";
  // La tacca indica il 100% della media. Rimane un terzo di spazio per superarla.
  const share = average > 0 ? Math.min(1, total / (average * 1.5)) : 0;

  return (
    <div className={`sector-scene-data sector-pair sector-events${paused ? " is-paused" : ""}`}>
      <div>
        <div className="sector-metric">Eventi in corso <b>{formatStat(count)}</b></div>
        <div className="sector-event-progress">
          <span
            className={`sector-meter${continuous ? " is-continuous" : ""}`}
            role="progressbar"
            aria-label="Avanzamento medio degli eventi"
            aria-valuenow={continuous ? undefined : percent ?? 0}
            aria-valuetext={continuous ? "Attività continua" : count ? undefined : "Nessun evento in corso"}
          >
            <i style={continuous ? undefined : { transform: `scaleX(${fraction ?? 0})` }} />
          </span>
          {percent !== undefined && <small>{percent}%</small>}
        </div>
      </div>
      <div className="sector-contacts" title={`${formatStat(total)} contatti · ${comparison}`}>
        <div className="sector-metric">
          Contatti del mese <b>{total >= 10_000 ? formatCompactNumber(total) : formatStat(total)}</b>
        </div>
        <div className="sector-event-progress">
          <span
            className={`sector-meter${average > 0 ? " has-reference" : ""}`}
            role={average > 0 ? "meter" : undefined}
            aria-label={average > 0 ? "Contatti dagli eventi nel mese" : undefined}
            aria-valuemin={average > 0 ? 0 : undefined}
            aria-valuemax={average > 0 ? average * 1.5 : undefined}
            aria-valuenow={average > 0 ? Math.min(total, average * 1.5) : undefined}
            aria-valuetext={average > 0 ? `${formatStat(total)} contatti · ${comparison}` : undefined}
          >
            <i style={{ transform: `scaleX(${share})` }} />
          </span>
        </div>
      </div>
    </div>
  );
}
