import { Icon } from "../../components/common/Icon";
import type { AcquisitionEventDefinition } from "../../content/events";
import { EventLandscape } from "./EventLandscape";
import { POTENTIAL_LEVELS, wearLevel } from "./eventMeters";

type Props = {
  event: AcquisitionEventDefinition;
  illustrated: boolean;
  seconds: number;
  wear: number;
};

const RISK_LEVELS = ["Nessuno", "Molto basso", "Basso", "Medio", "Alto", "Altissimo"];

function EventMeter({ kind, level }: { kind: "contacts" | "wear"; level: number }) {
  const potential = kind === "contacts";
  const label = potential ? "Potenzialità" : "Rischio";
  const max = POTENTIAL_LEVELS.length;
  return (
    <div className="event-meter" data-kind={kind} data-level={level}
      role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={max}
      aria-valuenow={level} aria-valuetext={potential ? POTENTIAL_LEVELS[level - 1] : RISK_LEVELS[level]}>
      <span>{label}</span>
      <span className="event-meter-track" aria-hidden="true">
        <i style={{ width: `${level / max * 100}%` }} />
      </span>
    </div>
  );
}

export function PhoneEventInfo({ event, illustrated, seconds, wear }: Props) {
  return (
    <>
      <div className="phone-event-heading">
        {illustrated && <EventLandscape id={event.id} />}
        <h2>{event.title}</h2>
        <div className="phone-event-requirements">
          <span><Icon name="clock" />{seconds} s</span>
          <span>
            <Icon name="saber" />{event.requiredSwords} {event.requiredSwords === 1 ? "spada" : "spade"}
            <span className="sr-only">{event.requiredSwords === 1 ? " libera" : " libere"}</span>
          </span>
        </div>
      </div>
      <div className="phone-event-meters">
        <EventMeter kind="contacts" level={POTENTIAL_LEVELS.indexOf(event.potential) + 1} />
        <EventMeter kind="wear" level={wearLevel(wear)} />
      </div>
    </>
  );
}
