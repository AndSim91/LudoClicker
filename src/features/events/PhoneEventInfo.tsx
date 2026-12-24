import { Clock3, Sword, UsersRound } from "lucide-react";
import { formatWholeCurrency } from "../../shared/formatters";
import { POTENTIAL_LEVELS, wearLevel } from "./eventMeters";
import { compactWait, type EventPresentation } from "./eventPresentation";

function EventMeter({ label, level, value, wear }: {
  label: string;
  level: number;
  value: string;
  wear?: boolean;
}) {
  return (
    <div className="event-meter" data-kind={wear ? "wear" : "contacts"} data-level={level}
      role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={POTENTIAL_LEVELS.length}
      aria-valuenow={level} aria-valuetext={value}>
      <span>{label} <strong>{value}</strong></span>
      <span aria-hidden="true">
        {POTENTIAL_LEVELS.map((part, index) => <i key={part} className={index < level ? "is-on" : ""} />)}
      </span>
    </div>
  );
}

export function PhoneEventRequirements({ event, copy = false }: { event: EventPresentation; copy?: boolean }) {
  const { definition, displayedDurationMs, startDurationMs } = event;
  return (
    <dl className="event-resources">
      <div><Clock3 aria-hidden /><dt>Durata</dt><dd>{Math.round((copy ? startDurationMs : displayedDurationMs) / 1000)} s</dd></div>
      <div><UsersRound aria-hidden /><dt>Iscritti</dt><dd>{definition.requiredMembers}</dd></div>
      <div><Sword aria-hidden /><dt>Spade</dt><dd>{definition.requiredSwords}</dd></div>
    </dl>
  );
}

export function PhoneEventInfo({ event }: { event: EventPresentation }) {
  const { definition, wear, disabled, onCooldown } = event;
  return (
    <>
      <p>{definition.description}</p>
      <PhoneEventRequirements event={event} />
      <div className="phone-event-meters">
        <EventMeter label="Potenziale" level={POTENTIAL_LEVELS.indexOf(definition.potential) + 1}
          value={definition.potential.replace(/a$/, "o")} />
        <EventMeter label="Usura" level={wearLevel(wear)} wear
          value={wear ? "+" + wear.toLocaleString("it-IT") : "0"} />
      </div>
      <dl className="event-terms">
        <div><dt>Costo di avvio</dt><dd>{definition.cost ? formatWholeCurrency(definition.cost) : "Gratis"}</dd></div>
        <div><dt>Attesa dopo l’evento</dt><dd>{compactWait(event.waitAfterEvent())}</dd></div>
      </dl>
      {disabled && !onCooldown && <p>{event.action} · {event.detail}</p>}
    </>
  );
}
