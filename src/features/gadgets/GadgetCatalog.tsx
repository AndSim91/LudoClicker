import { memo, useEffect, useLayoutEffect, useRef, useState } from "react";
import { ChevronRight, Gem } from "lucide-react";
import { Icon } from "../../components/common/Icon";
import { getHighestUnlockedGadgetRarity } from "../../game/gadgetRarity";
import { GADGET_DEFINITIONS, GADGET_PRODUCT_ORDER } from "../../content/gadgets";
import { GADGET_RARITIES, getGadgetRarityClassName } from "../../content/gadgetRarities";
import { getGadgetAudience, getGadgetWorkProgress } from "../../game/gadgetEconomy";
import type { GameState, GadgetProductId, GadgetProductState } from "../../game/types";
import { formatPercent, formatShortCurrency, formatStat, formatWholeCurrency } from "../../shared/formatters";
import { usePhone } from "../../shared/usePhone";
import { usePhoneBack } from "../../shared/usePhoneBack";
import { GadgetProductArtwork } from "./GadgetArtwork";
import { GadgetDetail, type PracticeAction } from "./GadgetDetail";
import { GadgetProductCard } from "./GadgetProductCard";
import { GadgetTestButtons } from "./GadgetWorkshop";
import { salesLeft, workTime, type GadgetRow, type WorkAction, type Workshop } from "./workshopModel";

const numbers = new Intl.NumberFormat("it-IT", { maximumFractionDigits: 2 });

function choiceHint(available: boolean, mustQueue: boolean, phone: boolean) {
  if (!available) return phone ? "Nessun lavoro avviabile ora. Apri un prodotto per i dettagli." : "Nessun lavoro avviabile ora.";
  if (mustQueue) return "Scegli un prodotto evidenziato da aggiungere alla coda. Paghi quando parte il lavoro.";
  return phone ? "Scegli un prodotto evidenziato per vedere costi e durata." : "Puoi avviare i lavori sulle schede evidenziate.";
}

const Thumbnail = memo(function Thumbnail({ id, product, locked }: {
  id: GadgetProductId; product: GadgetProductState; locked: boolean;
}) {
  return <GadgetProductArtwork productId={id} rarity={getHighestUnlockedGadgetRarity(product)}
    locked={locked} ribbon={locked ? "In arrivo" : undefined} />;
});

function useNewProducts(state: GameState) {
  const { products, returns } = state.gadgets;
  const unlocked = GADGET_PRODUCT_ORDER.filter(id => products[id].unlocked);
  const [previous, setPrevious] = useState({ unlocked, returns });
  const [updates, setUpdates] = useState<Partial<Record<GadgetProductId, string>>>({});
  if (unlocked.length !== previous.unlocked.length || returns !== previous.returns) {
    setPrevious({ unlocked, returns });
    const changes: typeof updates = {};
    for (const id of unlocked) {
      if (!previous.unlocked.includes(id)) changes[id] = "Progetto disponibile";
    }
    if (returns !== previous.returns) {
      for (const item of returns ?? []) {
        if (!previous.returns?.includes(item)) changes[item.productId] = "Tornato in vendita";
      }
    }
    if (Object.keys(changes).length) setUpdates(changes);
  }
  useEffect(() => {
    if (!Object.keys(updates).length) return;
    const timeout = window.setTimeout(() => setUpdates({}), 5000);
    return () => window.clearTimeout(timeout);
  }, [updates]);
  return updates;
}

function ProductStrip({ row, bench }: { row: GadgetRow; bench?: Workshop["benches"][number] }) {
  const { action, status } = row;
  if (bench) return (
    <span className="gadget-strip gadget-status">
      <strong>{status}</strong>
      <b>{Math.floor(getGadgetWorkProgress(bench.work))}%</b>
      <span>{workTime(bench.ms)}</span>
    </span>
  );
  if (!action?.next) return status && <strong className="gadget-strip gadget-status">{status}</strong>;
  return (
    <span className={`gadget-strip ${getGadgetRarityClassName(action.next)}`}>
      <Gem aria-hidden="true" />
      <span>Probabilità di salto</span>{" "}
      <b>{GADGET_RARITIES[action.next].label}</b>{" "}
      <b>{formatPercent(action.chance)}</b>
    </span>
  );
}

export function GadgetCatalog({ state, model, current, onSelect, choosing, outlook, playing, onWork, onPractice, onOpenStaff, onStart, onSkip }: {
  state: GameState;
  model: Workshop;
  current?: GadgetRow;
  onSelect: (id?: GadgetProductId) => void;
  choosing: boolean;
  outlook: boolean;
  playing: boolean;
  onWork: WorkAction;
  onPractice: PracticeAction;
  onOpenStaff?: () => void;
  onStart: (id: GadgetProductId) => void;
  onSkip: (id: GadgetProductId) => void;
}) {
  const catalog = useRef<HTMLElement>(null);
  const [expanded, setExpanded] = useState(false);
  const [order, setOrder] = useState<GadgetProductId[]>();
  const phone = usePhone();
  const [widePhone, setWidePhone] = useState(false);
  const wide = phone && widePhone;
  const updates = useNewProducts(state);
  useLayoutEffect(() => {
    if (!phone || !catalog.current || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(([entry]) => setWidePhone(entry.contentRect.width >= 780));
    observer.observe(catalog.current);
    return () => observer.disconnect();
  }, [phone]);
  const sortByRevenue = () => setOrder([...model.rows].sort((a, b) => b.revenue - a.revenue).map(row => row.id));
  const rank = (id: GadgetProductId) => order?.includes(id) ? order.indexOf(id) : model.rows.length;
  const rows = order ? [...model.rows].sort((a, b) => rank(a.id) - rank(b.id)) : model.rows;
  const selected = current?.id;
  // An unrelated test owns the action bar. Other jobs remain accessible in their own card.
  const otherTest = state.gadgets.minigame?.status === "ready" && state.gadgets.minigame.productId !== selected;
  const choices = rows.filter(row => row.action && !row.action.blocked);
  const detail = current && (expanded || wide || otherTest) && (
    <GadgetDetail key={current.id} row={current} mastery={state.network.gadgetMastery?.[current.id]}
      outlook={outlook} stopped={model.productivity <= 0} onWork={otherTest ? onWork : undefined}
      onPractice={onPractice} onOpenStaff={onOpenStaff} />
  );

  function select(id?: GadgetProductId, showDetails = false) {
    setExpanded(showDetails);
    onSelect(id);
    if (!id) return;
    requestAnimationFrame(() => {
      const target = catalog.current?.querySelector(wide ? ".gadget-detail" : ".is-selected");
      target?.scrollIntoView?.({ block: "nearest" });
    });
  }
  usePhoneBack(!!current && !playing, () => select());
  useEffect(() => {
    if (choosing) catalog.current?.scrollIntoView?.({ block: "start" });
  }, [choosing]);

  return (
    <section className={`gadget-catalog${wide && current ? " is-split" : ""}${wide ? " is-wide" : ""}`}
      ref={catalog} aria-label="Catalogo Gadget" data-tutorial-region="gadget-catalog" data-tutorial-target="true">
      <div className={phone ? "gadget-index" : "gadget-cards"}>
        <div className="gadget-sort">
          <h2>Catalogo</h2>
          <select aria-label="Ordina catalogo" value={order ? "revenue" : "unlock"}
            onChange={event => event.target.value === "unlock" ? setOrder(undefined) : sortByRevenue()}>
            <option value="unlock">Ordine di sblocco</option>
            <option value="revenue">Ricavi del mese</option>
          </select>
          {order && <button className="gadget-link" type="button" onClick={sortByRevenue}>Riordina</button>}
        </div>
        {choosing && <p className="gadget-choices" role="status">{choiceHint(choices.length > 0, model.mustQueue, phone)}</p>}
        {rows.map(row => {
          const { id, product, rarity, revenue, incoming, action, status } = row;
          const actionable = choosing && choices.includes(row);
          const artwork = <Thumbnail id={id} product={product} locked={!!incoming} />;
          if (!phone) {
            const test = state.gadgets.minigame;
            return (
              <GadgetProductCard key={id} row={row} artwork={artwork} mastery={state.network.gadgetMastery?.[id]}
                choice={actionable} update={updates[id]} stopped={model.productivity <= 0}
                onWork={onWork} onPractice={onPractice}
                testButtons={test?.status === "ready" && test.productId === id
                  ? <GadgetTestButtons inCard id={id} onStart={onStart} onSkip={onSkip} /> : null} />
            );
          }
          const name = GADGET_DEFINITIONS[id].name;
          const open = selected === id;
          const hint = product.prototypeCompleted ? undefined : product.projectPurchased ? "Prototipo" : "Progetto disponibile";
          return (
            <article key={id} className={`gadget-row ${getGadgetRarityClassName(rarity)}${open ? " is-selected" : ""}${
              incoming ? " is-incoming" : ""}${actionable ? " is-choice" : ""}${updates[id] ? " is-new" : ""}`}>
              <button type="button" className="gadget-row-toggle" disabled={!!incoming} aria-pressed={open}
                onClick={() => select(open ? undefined : id)}>
                <span className="gadget-summary">
                  {artwork}
                  <span className="gadget-identity">
                    <strong>{name}</strong>{" "}
                    {incoming ? <span>Sbloccato tra {salesLeft(incoming.remaining)} di {GADGET_DEFINITIONS[incoming.previousId].name}</span> :
                      hint ? <span>{hint}</span> :
                      <span><b>{GADGET_RARITIES[rarity].label}</b><span className="gadget-dot"> · </span>
                        <span className="gadget-quality">Qualità {product.rarities[rarity].quality}%</span></span>}
                    {updates[id] && updates[id] !== hint && <em role="status">{updates[id]}</em>}
                    {GADGET_DEFINITIONS[id].premiumOnly && <span>Solo premium</span>}
                    {actionable && <em>{action?.label}</em>}
                  </span>{" "}
                  {!incoming && <span className="gadget-revenue" title={formatWholeCurrency(revenue)}>
                    <small>Questo mese</small>{" "}
                    {revenue >= 100000 ? formatShortCurrency(revenue) : formatWholeCurrency(revenue)}
                  </span>}
                </span>{" "}
                {!incoming && (product.prototypeCompleted || status) &&
                  <ProductStrip row={row} bench={model.benches.find(item => item.work.productId === id)} />}
              </button>
              {!incoming && <button className="gadget-more" type="button" aria-label={`Dettagli e varianti di ${name}`}
                aria-expanded={open && !!detail} aria-controls={open && detail ? `detail-${id}` : undefined}
                onClick={() => open && (otherTest || wide) ? select() : select(id, !open || !expanded)}>
                <ChevronRight aria-hidden="true" />
              </button>}
              {!wide && open && detail}
            </article>
          );
        })}
        <details className="gadget-audience">
          <summary>Pubblico <b>{formatStat(getGadgetAudience(state))}</b> · Produttività <b>{numbers.format(model.productivity)}</b><Icon name="info" /></summary>
          Oltre il pubblico raggiungibile continuano vendite extra per regali, sostituzioni e acquisti ripetuti.
          Non consumano il pubblico che diventerà raggiungibile in futuro. Trovi i potenziamenti in Upgrade.
        </details>
      </div>
      {wide && detail}
    </section>
  );
}
