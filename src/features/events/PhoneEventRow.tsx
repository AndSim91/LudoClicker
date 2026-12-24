import { Clock3, CopyPlus, Hourglass, Info, Play, Sword, UsersRound } from "lucide-react";
import { useState } from "react";
import { ProgressBar } from "../../components/common/ProgressBar";
import type { AcquisitionEventId } from "../../game/types";
import { formatWholeCurrency } from "../../shared/formatters";
import { EventLandscape } from "./EventLandscape";
import { PhoneEventDialog, type EventPanel } from "./PhoneEventDialog";
import { compactWait, type EventPresentation } from "./eventPresentation";

type Props = {
  event: EventPresentation;
  illustrated: boolean;
  onStart: (id: AcquisitionEventId) => void;
  onCancel: (id: string) => void;
  onDialogOpenChange?: (open: boolean) => void;
};

function EventActions({ event, expanded, onStart, onCopy, onInterrupt }: {
  event: EventPresentation;
  expanded?: boolean;
  onStart: () => void;
  onCopy: () => void;
  onInterrupt: () => void;
}) {
  const { definition, matching, copy, status, action, main, disabled, clockLeft, cooldownRemaining } = event;
  const tutorial = !expanded && definition.id === "park-sparring";
  const price = definition.cost ? formatWholeCurrency(definition.cost) : "Gratis";
  return (
    <div className="phone-event-actions" data-state={status}>
      <button type="button" className={matching ? "event-action event-cancel-button" : "event-action"}
        aria-label={action} disabled={disabled}
        data-tutorial-region={tutorial ? "park-sparring-action" : undefined}
        data-tutorial-target={tutorial ? "true" : undefined}
        onClick={matching ? onInterrupt : onStart}>
        {matching ? <>
          <small>{expanded ? "Interrompi" : main}</small>
          <strong>{clockLeft}</strong>
        </> : event.onCooldown ? <>
          <Hourglass aria-hidden /> Tra {compactWait(cooldownRemaining)}
        </> : disabled ? main : <>
          <Play aria-hidden fill="currentColor" />{expanded && "Avvia · "}{price}
        </>}
      </button>
      {copy && (
        <button type="button" className="event-copy-action" aria-haspopup="dialog"
          aria-label={`${copy.label} · ${definition.title}`} onClick={onCopy}>
          {expanded ? <>
            Copia · {copy.cost ? formatWholeCurrency(copy.cost) : "Gratis"}
            <small>−{copy.cut}% contatti</small>
          </> : <CopyPlus aria-hidden />}
        </button>
      )}
      {(matching || event.onCooldown) && (
        <ProgressBar className={`event-action-fill${matching ? "" : " is-cooldown"}`} ariaHidden
          value={event.progress} durationMs={event.progressDuration} />
      )}
    </div>
  );
}

export function PhoneEventRow({ event, illustrated, onStart, onCancel, onDialogOpenChange }: Props) {
  const [panel, setPanel] = useState<EventPanel | null>(null);
  const { definition, matching } = event;
  const { id, title, requiredMembers, requiredSwords } = definition;
  const tutorial = id === "park-sparring";
  const close = () => setPanel(null);
  const start = () => {
    close();
    onStart(id);
  };
  function confirm(kind: "copy" | "interrupt") {
    if (matching) setPanel({ kind, eventId: matching.id, fromDetails: panel?.kind === "details" });
  }
  const actions = (expanded: boolean) => (
    <EventActions event={event} expanded={expanded} onStart={start}
      onCopy={() => confirm("copy")} onInterrupt={() => confirm("interrupt")} />
  );
  return (
    <article className="event-row" data-event={id} data-state={event.status}
      data-tutorial-region={tutorial ? "park-sparring-event" : undefined}
      data-tutorial-target={tutorial ? "true" : undefined}>
      {illustrated && <EventLandscape id={id} />}
      <div className="phone-event-heading">
        <h2>
          <button type="button" aria-haspopup="dialog" onClick={() => setPanel({ kind: "details" })}>
            <span>{title}{"\u00a0"}<Info aria-hidden /></span>
          </button>
        </h2>
        <div className="phone-event-requirements">
          <span><Clock3 aria-hidden />{Math.round(event.displayedDurationMs / 1000)} s</span>
          <span><UsersRound aria-hidden />{requiredMembers}<span className="sr-only"> iscritti necessari</span></span>
          <span><Sword aria-hidden />{requiredSwords}<span className="sr-only"> spade necessarie</span></span>
        </div>
      </div>
      {actions(false)}
      {panel && (panel.kind === "details" || (matching?.id === panel.eventId &&
        (panel.kind !== "copy" || event.copy))) && (
        <PhoneEventDialog event={event} panel={panel} illustrated={illustrated}
          onOpenChange={onDialogOpenChange} onClose={close}
          onBack={() => setPanel({ kind: "details" })} onStart={start}
          onCancel={() => {
            if (panel.kind === "interrupt") onCancel(panel.eventId);
            close();
          }}>
          {actions(true)}
        </PhoneEventDialog>
      )}
    </article>
  );
}
