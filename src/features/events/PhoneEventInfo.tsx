import { Icon } from "../../components/common/Icon";
import type { AcquisitionEventDefinition } from "../../content/events";
import { EventArt } from "./EventArt";
import { POTENTIAL_LEVELS, wearLevel } from "./eventMeters";

type Props = {
  event: AcquisitionEventDefinition;
  illustrated: boolean;
  seconds: number;
  wear: number;
  contacts: string;
};

function EventMeter({ kind, level, value }: {
  kind: "contacts" | "wear";
  level: number;
  value: string;
}) {
  const potential = kind === "contacts";
  const label = potential ? "Potenzialità" : "Rischio";
  const detail = potential ? `${value} ${value === "1" ? "contatto possibile" : "contatti possibili"}` : `${value} punti di usura`;
  return (
    <div className="event-meter" data-kind={kind} data-level={level}
      role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={POTENTIAL_LEVELS.length}
      aria-valuenow={level} aria-valuetext={detail} title={detail}>
      <span>{label}</span>
      <strong><Icon name={potential ? "contact" : "wrench"} />{value}</strong>
      <span className="event-meter-track" aria-hidden="true">
        {POTENTIAL_LEVELS.map((step, index) => <i key={step} className={index < level ? "filled" : undefined} />)}
      </span>
    </div>
  );
}

export function PhoneEventInfo({ event, illustrated, seconds, wear, contacts }: Props) {
  return (
    <>
      <div className="phone-event-heading">
        {illustrated && <EventArt id={event.id} />}
        <h2>{event.title}</h2>
      </div>
      <div className="phone-event-requirements">
        <span><Icon name="clock" />{seconds} s</span>
        <span>
          <Icon name="saber" />{event.requiredSwords} {event.requiredSwords === 1 ? "spada" : "spade"}<span className="sr-only">{event.requiredSwords === 1 ? " libera" : " libere"}</span>
        </span>
      </div>
      <div className="phone-event-meters">
        <EventMeter kind="contacts" level={POTENTIAL_LEVELS.indexOf(event.potential) + 1} value={contacts} />
        <EventMeter kind="wear" level={wearLevel(wear)} value={wear ? `+${wear.toLocaleString("it-IT")}` : "0"} />
      </div>
    </>
  );
}
