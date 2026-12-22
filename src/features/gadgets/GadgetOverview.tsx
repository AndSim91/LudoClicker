import { ArrowUpToLine, ChevronDown, ChevronRight, ListOrdered, Users, X } from "lucide-react";
import { GADGET_DEFINITIONS } from "../../content/gadgets";
import { formatCurrency, formatStat, formatWholeCurrency } from "../../shared/formatters";
import { workTime, type EditQueue, type Workshop } from "./workshopModel";

const average = new Intl.NumberFormat("it-IT", { maximumFractionDigits: 1 });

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
        Media mensile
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

export function GadgetQueue({ model, funds, onEdit, choosing, onChoose }: {
  model: Workshop;
  funds: number;
  onEdit: EditQueue;
  choosing: boolean;
  onChoose: () => void;
}) {
  const { queue, free, benches } = model;
  const next = queue[0];
  if (!next && free > 0) return null;
  const available = model.rows.some(row => row.action?.queue);
  return (
    <section className="gadget-queue" aria-label="Coda di lavoro">
      {next ? (
        <details>
          <summary>
            <ListOrdered aria-hidden="true" />
            <strong>Coda di lavoro · {queue.length}</strong>
            <span>Prossimo · {GADGET_DEFINITIONS[next.productId].name}</span>
            <span className="gadget-queue-wait">{nextStart(model, funds)}</span>
            <ChevronDown aria-hidden="true" />
          </summary>
          <p>Il primo lavoro parte appena un banco è libero. Paghi all’avvio. Se mancano fondi, puoi dare precedenza a un altro lavoro.</p>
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
        </details>
      ) : (
        <div className="gadget-queue-empty">
          <ListOrdered aria-hidden="true" />
          <strong>{benches.length === 1 ? "Banco occupato" : "Banchi occupati"}</strong>
          <span>{available ? "Accoda il prossimo lavoro dal catalogo." : "Nessun altro lavoro disponibile."}
            {benches.length < 3 && " Con Multitasking puoi usare fino a 3 banchi insieme."}</span>
        </div>
      )}
      {!free && available && <button className="gadget-link" type="button" aria-pressed={choosing} onClick={onChoose}>
        {choosing ? "Tutto il catalogo" : "Scegli lavoro"}
      </button>}
    </section>
  );
}
