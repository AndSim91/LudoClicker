import { useLayoutEffect, useRef, useState } from "react";
import { usePhoneBack } from "../../shared/usePhoneBack";
import { ArrowUpToLine, ChevronRight, ListOrdered, Users, X } from "lucide-react";
import { GADGET_DEFINITIONS } from "../../content/gadgets";
import { formatCurrency, formatStat, formatWholeCurrency } from "../../shared/formatters";
import { workTime, type EditQueue, type Workshop } from "./workshopModel";

const average = new Intl.NumberFormat("it-IT", { maximumFractionDigits: 1 });

export function GadgetIncome({ model }: { model: Workshop }) {
  return (
    <div className="gadget-month" title={model.income.months
      ? `Media degli incassi effettivi · ${model.income.months === 1 ? "ultimo mese concluso" : `ultimi ${model.income.months} mesi conclusi`}`
      : "Stima basata sul catalogo attuale, in attesa del primo mese di vendite concluso"}>
      {model.income.months ? "Ricavi medi al mese" : "Ricavi stimati al mese"}
      <strong>{formatWholeCurrency(model.income.value)}</strong>
      <small>Questo mese · {formatWholeCurrency(model.total)}</small>
    </div>
  );
}

export function GadgetStats({ model, onOpenStaff }: { model: Workshop; onOpenStaff?: () => void }) {
  const { staff, sales } = model;
  const period = sales.months === 1 ? "Ultimo mese concluso" : `Ultimi ${sales.months} mesi conclusi`;
  return (
    <div className="gadget-stats">
      <button type="button" onClick={onOpenStaff} disabled={!onOpenStaff}
        aria-label={`Collaboratori assegnati ai Gadget · ${staff}. Apri gestione`}>
        Collaboratori
        <strong><Users aria-hidden="true" />{formatStat(staff)}{onOpenStaff && <ChevronRight aria-hidden="true" />}</strong>
      </button>
      <div title={sales.months ? period : "La media si aggiorna alla fine di ogni mese di gioco"}>
        Vendite medie
        <strong>{sales.average === undefined ? "—" : `${average.format(sales.average)} pz`}</strong>
        <small>{sales.months ? period : "In attesa di dati"}</small>
      </div>
      <div>
        Vendite del mese
        <strong>{sales.units === undefined ? "—" : `${formatStat(sales.units)} pz`}</strong>
        {sales.units === undefined && <small>Dal prossimo mese</small>}
      </div>
    </div>
  );
}

function nextStart(model: Workshop, funds: number) {
  if (model.productivity <= 0) return "In attesa di collaboratori";
  if (!Number.isFinite(model.queue[0].ms)) return "In pausa";
  const missing = model.queue[0].cost - funds;
  const wait = model.earliest > 0 ? `Banco libero tra ${workTime(model.earliest)}` : "";
  const money = missing > 0 ? `Mancano ${formatCurrency(missing)}` : "";
  return [wait, money].filter(Boolean).join(" · ") || "In avvio";
}

export function GadgetQueue({ model, funds, onEdit }: {
  model: Workshop;
  funds: number;
  onEdit: EditQueue;
}) {
  const { queue } = model;
  const [open, setOpen] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const close = () => setOpen(false);
  usePhoneBack(open, close);
  useLayoutEffect(() => {
    const element = dialog.current;
    if (!element || !open) return;
    if (element.showModal) element.showModal();
    else element.setAttribute("open", "");
    return () => element.close?.();
  }, [open]);
  const next = queue[0];
  const waiting = model.productivity <= 0 || next.cost > funds;
  const status = nextStart(model, funds);
  const title = GADGET_DEFINITIONS[next.productId].name + " · " + status;
  return (
    <>
      <button type="button" className={`gadget-queued${waiting ? " is-waiting" : ""}`} title={title}
        aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen(true)}>
        <ListOrdered aria-hidden="true" />{queue.length} in coda<ChevronRight aria-hidden="true" />
      </button>
      {open && <dialog ref={dialog} className="gadget-queue" aria-label="Coda di lavoro"
        onCancel={event => { event.preventDefault(); close(); }}
        onClick={event => { if (event.target === event.currentTarget) close(); }}>
        <div>
          <header>
            <strong>Coda di lavoro · {queue.length}</strong>
            <button type="button" aria-label="Chiudi coda" onClick={close}><X /></button>
          </header>
          <strong className="gadget-queue-wait">{title}</strong>
          <p>Paghi solo all’avvio. Il primo lavoro parte sul primo banco libero.</p>
          <ol>
            {queue.map(({ productId, kind, cost, ms }, index) => {
              const name = GADGET_DEFINITIONS[productId].name;
              return (
                <li key={productId}>
                  <span>{index + 1}</span>
                  <div><b>{name}</b><small>{kind === "development" ? "Progetto" : "Revisione"} · {workTime(ms)}</small></div>
                  <strong>{formatWholeCurrency(cost)}</strong>
                  {index > 0 && <button type="button" title="Porta in cima" aria-label={`Porta ${name} in cima`}
                    onClick={() => onEdit(productId, "first")}><ArrowUpToLine /></button>}
                  <button type="button" title="Togli dalla coda" aria-label={`Togli ${name} dalla coda`}
                    onClick={() => onEdit(productId, "remove")}><X /></button>
                </li>
              );
            })}
          </ol>
        </div>
      </dialog>}
    </>
  );
}
