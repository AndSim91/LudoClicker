import { Icon } from "../../components/common/Icon";
import type { AcquisitionEventDefinition } from "../../content/events";
import { EventArt } from "./EventArt";

type Props = {
  event: AcquisitionEventDefinition;
  illustrated: boolean;
  seconds: number;
  wear: number;
};

export function PhoneEventInfo({ event, illustrated, seconds, wear }: Props) {
  return (
    <>
      <details className="phone-event-description">
        <summary>
          {illustrated && <EventArt id={event.id} />}
          <h2>{event.title}</h2>
          <span>{event.location}</span>
          <Icon name="chevron" />
        </summary>
        <p>{event.description}</p>
      </details>
      <div className="phone-event-requirements">
        <span><Icon name="clock" />{seconds} s</span>
        <span><Icon name="people" />{event.requiredMembers} {event.requiredMembers === 1 ? "iscritto" : "iscritti"}</span>
        <span><Icon name="saber" />{event.requiredSwords} {event.requiredSwords === 1 ? "spada" : "spade"}</span>
        {wear > 0 && <span><Icon name="wrench" />+{wear.toLocaleString("it-IT")} usura</span>}
      </div>
    </>
  );
}
