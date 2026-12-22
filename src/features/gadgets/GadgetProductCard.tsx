import type { CSSProperties, ReactNode } from "react";
import { GADGET_DEFINITIONS } from "../../content/gadgets";
import { GADGET_RARITIES, getGadgetRarityClassName } from "../../content/gadgetRarities";
import { getGadgetFamilyProfit, getGadgetFamilyUnitsSold } from "../../game/gadgetRarity";
import type { GadgetRarity } from "../../game/types";
import { formatCurrency, formatPercent, formatStat, formatWholeCurrency } from "../../shared/formatters";
import { RarityInfo, Variants, WorkButton, type PracticeAction } from "./GadgetDetail";
import { salesLeft, type GadgetRow, type WorkAction } from "./workshopModel";

function RarityRail({ row }: { row: GadgetRow }) {
  const { action, product } = row;
  if (!action?.next) {
    return <span className={`gadget-product-rail${product.prototypeCompleted ? " is-solid" : ""}`} aria-hidden="true" />;
  }
  const label = `Possibilità di salto a ${GADGET_RARITIES[action.next].label}`;
  return (
    <span className="gadget-product-rail is-rarity-progress" role="progressbar"
      aria-label={label} aria-valuenow={Math.round(action.chance * 10000) / 100}
      title={`${label} · ${formatPercent(action.chance)}`}
      style={{ "--next-rarity": `var(--rarity-${action.next}-accent)` } as CSSProperties}>
      <span style={{ height: `${action.chance * 100}%` }} />
    </span>
  );
}

function ProductStatus({ row, stopped }: { row: GadgetRow; stopped: boolean }) {
  const { status, product, rarity, incoming } = row;
  if (incoming) {
    return <span className="gadget-status-label is-ready">
      Sbloccato tra {salesLeft(incoming.remaining)} di {GADGET_DEFINITIONS[incoming.previousId].name}
    </span>;
  }
  if (status) return <span className="gadget-status-label">{status}</span>;
  if (!product.accepted) return null;
  if (!product.rarities[rarity].quality) return <span className="gadget-status-label is-warning">Variante non vendibile</span>;
  if (stopped) return <span className="gadget-status-label is-warning">Vendita in pausa</span>;
  return <span className="gadget-status-label is-selling">Vendita automatica attiva</span>;
}

export function GadgetProductCard({ row, artwork, mastery, testButtons, choice, update, stopped, onWork, onPractice }: {
  row: GadgetRow;
  artwork: ReactNode;
  mastery?: readonly GadgetRarity[];
  testButtons?: ReactNode;
  choice: boolean;
  update?: string;
  stopped: boolean;
  onWork: WorkAction;
  onPractice: PracticeAction;
}) {
  const { product, id, incoming, rarity, revenue } = row;
  const definition = GADGET_DEFINITIONS[id];
  const label = incoming ? "Già collaudato" : product.accepted ? "In catalogo"
    : product.projectPurchased ? "Prototipo" : "Progetto disponibile";
  return (
    <article aria-labelledby={`product-${id}`}
      className={`gadget-product-card ${getGadgetRarityClassName(rarity)}${incoming ? " is-incoming" : ""}${
        choice ? " is-choice" : ""}${update ? " is-new" : ""}`}>
      <RarityRail row={row} />
      <div className="gadget-product-visual">
        {artwork}
        <RarityInfo row={row} card />
      </div>
      <div className="gadget-product-heading">
        {product.accepted && <span className="gadget-month">Questo mese<strong>{formatWholeCurrency(revenue)}</strong></span>}
        <span className="gadget-product-label" role={update ? "status" : undefined}>
          {update ?? label}{definition.premiumOnly && " · Solo premium"}
        </span>
        <h3 id={`product-${id}`}>{definition.name}</h3>
        <p>{definition.description}</p>
      </div>
      {!incoming && product.prototypeCompleted && (
        <div className="gadget-product-data">
          <Variants card row={row} mastery={mastery} onPractice={onPractice} />
          {product.accepted && <p className="gadget-product-total">
            {formatStat(getGadgetFamilyUnitsSold(product))} vendute · {formatCurrency(getGadgetFamilyProfit(product))} totali
          </p>}
        </div>
      )}
      <div className="gadget-product-status">
        <ProductStatus row={row} stopped={stopped} />
      </div>
      <div className="gadget-product-actions">
        {testButtons ?? <WorkButton row={row} onWork={onWork} />}
      </div>
    </article>
  );
}
