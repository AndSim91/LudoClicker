import { MapPin, X } from "lucide-react";
import { useLayoutEffect, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { formatWholeCurrency } from "../../shared/formatters";
import { usePhoneBack } from "../../shared/usePhoneBack";
import { EventLandscape } from "./EventLandscape";
import { PhoneEventInfo, PhoneEventRequirements } from "./PhoneEventInfo";
import type { EventPresentation } from "./eventPresentation";

export type EventPanel = { kind: "details" } | {
  kind: "copy" | "interrupt";
  eventId: string;
  fromDetails: boolean;
};

type Props = {
  event: EventPresentation;
  panel: EventPanel;
  illustrated: boolean;
  onOpenChange?: (open: boolean) => void;
  onClose: () => void;
  onBack: () => void;
  onStart: () => void;
  onCancel: () => void;
  children: ReactNode;
};

const titles = {
  details: "Dettagli evento",
  copy: "Altra copia",
  interrupt: "Interrompere l’evento?",
};

export function PhoneEventDialog({
  event, panel, illustrated, onOpenChange, onClose, onBack, onStart, onCancel, children,
}: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const { definition, copy, matching } = event;
  const { kind } = panel;
  const nested = panel.kind !== "details" && panel.fromDetails;
  const back = nested ? onBack : onClose;
  usePhoneBack(true, back);
  useLayoutEffect(() => {
    const element = dialog.current!;
    onOpenChange?.(true);
    if (element.showModal) element.showModal();
    else element.setAttribute("open", "");
    return () => {
      element.close?.();
      onOpenChange?.(false);
    };
  }, [onOpenChange]);

  useLayoutEffect(() => {
    dialog.current?.querySelector("button")?.focus({ preventScroll: true });
  }, [kind]);

  return createPortal(
    <dialog ref={dialog} className="phone-event-dialog" data-event={definition.id}
      aria-labelledby="event-dialog-heading event-dialog-name"
      onCancel={e => { e.preventDefault(); back(); }}
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="event-sheet">
        <header>
          <strong id="event-dialog-heading">{titles[kind]}</strong>
          <button type="button" aria-label="Chiudi" onClick={onClose}><X aria-hidden /></button>
        </header>
        <div className="event-sheet-body" key={kind}>
          <div className="event-sheet-title">
            {illustrated && <EventLandscape id={definition.id} />}
            <div>
              <h2 id="event-dialog-name">{definition.title}</h2>
              <span><MapPin aria-hidden />{definition.location}</span>
            </div>
          </div>
          {kind === "details" && <PhoneEventInfo event={event} />}
          {kind === "copy" && copy && <>
            <PhoneEventRequirements event={event} copy />
            <dl className="event-terms">
              <div><dt>Costo della copia</dt><dd>{copy.cost ? formatWholeCurrency(copy.cost) : "Gratis"}</dd></div>
              <div><dt>Contatti rispetto alla prima</dt><dd>−{copy.cut}%</dd></div>
            </dl>
            <p>L’attesa per ripartire inizia quando finisce l’ultima copia.</p>
            {copy.blocker && <p><strong>{copy.blocker}.</strong></p>}
          </>}
          {kind === "interrupt" && matching && <>
            <dl className="event-terms">
              <div><dt>{event.copiesRunning > 1 ? "Prima copia in corso" : "Tempo rimasto"}</dt><dd>{event.clockLeft}</dd></div>
            </dl>
            <p>Se interrompi, recuperi il costo di avvio. Rimane il 25% dell’usura prevista.</p>
          </>}
        </div>
        <footer>
          {kind === "details" ? children : (
            <div className="event-confirm" role="group" aria-labelledby="event-dialog-heading">
              <button type="button" onClick={back}>{nested ? "Indietro" : kind === "copy" ? "Annulla" : "Continua"}</button>
              {kind === "copy" ? (
                <button type="button" className="confirm-copy" disabled={!copy || Boolean(copy.blocker)} onClick={onStart}>Avvia copia</button>
              ) : (
                <button type="button" className="confirm-interrupt" onClick={onCancel}>Interrompi</button>
              )}
            </div>
          )}
        </footer>
      </div>
    </dialog>,
    document.body,
  );
}
