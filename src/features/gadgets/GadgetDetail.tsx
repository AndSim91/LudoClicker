import { Gem, Tag } from "lucide-react";
import { Icon } from "../../components/common/Icon";
import { ProgressBar } from "../../components/common/ProgressBar";
import { GADGET_DEFINITIONS } from "../../content/gadgets";
import {
  GADGET_RARITIES, GADGET_RARITY_UNLOCK_SCORE_THRESHOLD, getGadgetRarityClassName,
} from "../../content/gadgetRarities";
import { getGadgetFamilyProfit, getGadgetFamilyUnitsSold, getUnlockedGadgetRarities } from "../../game/gadgetRarity";
import type { GadgetProductId, GadgetRarity } from "../../game/types";
import { formatCurrency, formatPercent, formatStat, formatWholeCurrency } from "../../shared/formatters";
import { GadgetBenchArtwork } from "./GadgetArtwork";
import { salesLeft, workTime, type GadgetRow, type WorkAction } from "./workshopModel";

const earnings = (value: number) => Number.isInteger(value) ? formatWholeCurrency(value) : formatCurrency(value);

export type PracticeAction = (id: GadgetProductId, rarity: GadgetRarity) => void;

export function WorkButton({ row, onWork }: { row: GadgetRow; onWork: WorkAction }) {
  const { action, id } = row;
  if (!action) return null;
  return (
    <>
      {action.blocked && <p className="gadget-caution">{action.blocked}</p>}
      <div className="gadget-cost">
        <button type="button" className="gadget-command" disabled={!!action.blocked}
          onClick={() => onWork(id, action.kind)}>
          {action.label} · {formatWholeCurrency(action.cost)}
        </button>
        <span><Icon name="clock" />{workTime(action.ms)}</span>
      </div>
    </>
  );
}

function Variants({ row, mastery, onPractice }: {
  row: GadgetRow; mastery?: readonly GadgetRarity[]; onPractice: PracticeAction;
}) {
  const variants = getUnlockedGadgetRarities(row.product);
  return (
    <table className="gadget-variants" aria-label="Rarità sbloccate">
      <thead><tr><th>Variante</th><th>Qualità</th><th>Vendute</th><th>Ricavi totali</th></tr></thead>
      <tbody>
        {variants.map(rarity => {
          const variant = row.product.rarities[rarity];
          const { label } = GADGET_RARITIES[rarity];
          return (
            <tr key={rarity} className={getGadgetRarityClassName(rarity)}>
              <th scope="row">{label}</th>
              <td>
                <div className="gadget-grade">
                  {variant.quality}%
                  {mastery?.includes(rarity) ? (
                    <button type="button" aria-label={`Maestria ${label} · Rigioca per allenarti`}
                      onClick={() => onPractice(row.id, rarity)}>
                      <Icon name="play" /><span>Maestria<small>Rigioca per allenarti</small></span>
                    </button>
                  ) : <ProgressBar label={`Qualità ${label}`} value={variant.quality} />}
                </div>
              </td>
              <td>{formatStat(variant.unitsSold)}</td>
              <td>{earnings(variant.totalProfit)}</td>
            </tr>
          );
        })}
      </tbody>
      {variants.length > 1 && <tfoot>
        <tr><th colSpan={2}>Totale</th><td>{formatStat(getGadgetFamilyUnitsSold(row.product))}</td>
          <td>{earnings(getGadgetFamilyProfit(row.product))}</td></tr>
      </tfoot>}
    </table>
  );
}

export function StaffNotice({ onOpenStaff, selling }: { onOpenStaff?: () => void; selling?: boolean }) {
  return (
    <div className="gadget-caution">
      {selling
        ? "Assegna un collaboratore ai Gadget per gestire le vendite."
        : "Il lavoro resta fermo finché non assegni un collaboratore ai Gadget."}
      {onOpenStaff && <button className="gadget-link" type="button" onClick={onOpenStaff}>Gestisci Collaboratori</button>}
    </div>
  );
}

export function GadgetDetail({ row, mastery, outlook, stopped, onWork, onPractice, onOpenStaff }: {
  row: GadgetRow;
  mastery?: readonly GadgetRarity[];
  outlook: boolean;
  stopped: boolean;
  onWork: WorkAction;
  onPractice: PracticeAction;
  onOpenStaff?: () => void;
}) {
  const { product, id, action, rarity, returning, status } = row;
  const definition = GADGET_DEFINITIONS[id];
  const sold = getGadgetFamilyUnitsSold(product);
  const next = action?.next;
  return (
    <section className={`gadget-detail ${getGadgetRarityClassName(rarity)}`} id={`detail-${id}`}
      aria-label={`Dettaglio ${definition.name}`}>
      <div className="gadget-showcase">
        {!outlook && <GadgetBenchArtwork productId={id} />}
        <div>
          <h2>{definition.name}</h2>
          {product.prototypeCompleted && <strong><Gem aria-hidden="true" />{GADGET_RARITIES[rarity].label}</strong>}
          {product.accepted && <p>
            <span><Tag aria-hidden="true" />{formatStat(sold)} vendute</span>
            <span><Icon name="coin" />{earnings(getGadgetFamilyProfit(product))} totali</span>
          </p>}
        </div>
      </div>
      {product.prototypeCompleted ? (
        <Variants row={row} mastery={mastery} onPractice={onPractice} />
      ) : <p>{definition.description}</p>}
      {definition.premiumOnly && <strong className="gadget-premium">Solo premium</strong>}
      {status && <strong className="gadget-status">{status}</strong>}
      {product.accepted && product.rarities[rarity].quality === 0 &&
        <p className="gadget-caution">Variante non vendibile con qualità zero.</p>}
      {returning && (
        <p className="gadget-return">
          Tra {salesLeft(returning.remaining)} torna gratis {definition.name} · {GADGET_RARITIES[returning.rarity].label}.
        </p>
      )}
      {next && (
        <div className={`gadget-chance ${getGadgetRarityClassName(next)}`}>
          <strong><Icon name="spark" />Occasione {GADGET_RARITIES[next].label} <b>{formatPercent(action.chance)}</b></strong>
          <span>Se capita, serve almeno il {GADGET_RARITY_UNLOCK_SCORE_THRESHOLD}% al collaudo.</span>
        </div>
      )}
      {action?.kind === "revision" && product.accepted && product.rarities[rarity].quality > 0 &&
        <p>La vendita continua durante la revisione.</p>}
      {stopped && action && <StaffNotice onOpenStaff={onOpenStaff} />}
      <WorkButton row={row} onWork={onWork} />
    </section>
  );
}
