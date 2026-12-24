import { Minus, Plus } from "lucide-react";
import { useState } from "react";

import { SchoolSaber } from "../../components/equipment/SchoolSaber";
import { getPlanSwordPrice } from "../../game/annualPlanning";
import { isDebtBlocked } from "../../game/debt";
import {
  getAvailableSwords,
  getEffectiveDamagedSwords,
  getEquipmentRepairStatus,
  getReservedSwords,
} from "../../game/equipment";
import { isOfficialSwordSupplierVisible } from "../../game/unlocks";
import { formatCurrency } from "../../shared/formatters";
import { usePhone } from "../../shared/usePhone";
import { planAmount } from "./annualLabels";
import type { PlanContext } from "./PlanPage";

const count = (value: number) => value.toLocaleString("it-IT");
type Quantity = 1 | 10 | 100 | "max";

/** «Spade della Scuola»: la stessa scheda della finestra delle spade del gioco. */
export function PlanSwords({ context }: { context: PlanContext }) {
  const phone = usePhone();
  const { state, plan, outcome, headroom, canBorrow } = context;
  const [quantityIndex, setQuantityIndex] = useState(0);
  const equipment = state.equipment;
  const planned = outcome.state.equipment;
  const damaged = getEffectiveDamagedSwords(equipment);
  const free = getAvailableSwords(equipment) + (plan.repair ? damaged : 0);
  const repair = getEquipmentRepairStatus(plan.repair ? planned : equipment, headroom, "plan");
  const price = getPlanSwordPrice(state);
  const blocked = isDebtBlocked(state);
  const maxSwords = Math.floor(Math.max(0, headroom) / price);
  const amounts: Quantity[] = ([1, 10, 100] as const).filter(
    (amount) => amount === 1 || canBorrow || headroom >= amount * price,
  );
  if (maxSwords > 1 && !amounts.includes(maxSwords as Quantity)) amounts.push("max");
  const quantity = amounts[quantityIndex % amounts.length];
  const amount = quantity === "max" ? maxSwords : quantity;
  const canBuy = !blocked && amount > 0 && headroom + 0.005 >= amount * price;
  const condition = damaged > 0 && !plan.repair
    ? `${count(damaged)} ${damaged === 1 ? "rotta" : "rotte"}`
    : equipment.wear > 0 && !plan.repair ? `${Math.ceil(equipment.wear)} pt di usura` : "In ordine";
  const cycleQuantity = () => setQuantityIndex((index) => (index + 1) % amounts.length);
  const multiplier = quantity === "max" ? "Max" : `×${quantity}`;
  const quantityLabel = `Quantità acquisto: ${quantity === "max" ? "massimo" : multiplier}. Premi per cambiare`;
  const legend = (
    <ul className="equipment-legend">
      <li className="is-healthy">Libere <strong>{count(getAvailableSwords(planned))}</strong></li>
      <li className="is-in-use">In uso <strong>{count(getReservedSwords(planned))}</strong></li>
      <li className="is-broken">Rotte <strong>{count(getEffectiveDamagedSwords(planned))}</strong></li>
      <li className="is-wear">Usura <strong>{Math.ceil(planned.wear)} pt</strong></li>
    </ul>
  );

  return (
    <div className="title-equipment-popover annual-swords">
      <section className={`equipment-quick-card is-${condition === "In ordine" ? "healthy" : damaged > 0 ? "critical" : "warning"}`} aria-label="Spade della Scuola">
        {phone ? (
          <details className="phone-sword-stock">
            <summary>
              <strong>{count(free)} {free === 1 ? "libera" : "libere"} su {count(equipment.totalSwords)}</strong>
              <small>{condition}</small>
            </summary>
            {legend}
          </details>
        ) : <>
          <div className="equipment-quick-heading">
            <h3>Spade della Scuola</h3>
            <b>{condition}</b>
          </div>
          <p className="equipment-quick-total">
            <strong>{count(free)}</strong>
            <span>
              {free === 1 ? "libera" : "libere"} su {count(equipment.totalSwords)}
              {plan.swords > 0 ? <> · <em className="annual-swords-arriving">+{count(plan.swords)} in arrivo</em></> : null}
            </span>
          </p>
        </>}
        <SchoolSaber
          equipment={planned}
          repair={repair}
          planning
          onRepair={() => context.onRepair(true)}
          size="large"
        />
        {plan.repair ? <p className="equipment-quick-note">Riparazione in programma</p> : null}
        {!phone && legend}
        <div className="equipment-quick-actions">
          {!isOfficialSwordSupplierVisible(state) ? (
            <p className="annual-swords-locked">
              <svg viewBox="0 0 16 16" aria-hidden="true"><rect x="3.5" y="7" width="9" height="6.5" rx="1" /><path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2" /></svg>
              Spade acquistabili solo dopo aver sbloccato «Fornitore ufficiale» negli Upgrade
            </p>
          ) : phone ? (
            <div className="phone-sword-order">
              <button type="button" className="phone-sword-unit" aria-label={amounts.length > 1 ? quantityLabel : undefined}
                disabled={amounts.length === 1} onClick={cycleQuantity}>
                Nuove spade {amounts.length > 1 && <span>{multiplier}</span>}
                <small>{blocked ? "Debito scaduto" : `${planAmount(price)} l’una`}</small>
              </button>
              <button type="button" disabled={!plan.swords} aria-label="Togli una spada"
                onClick={() => context.onSwords(plan.swords - 1)}><Minus size={18} /></button>
              <strong aria-live="polite">{count(plan.swords)}</strong>
              <button type="button" disabled={!canBuy} aria-label={amount === 1 ? "Aggiungi una spada" : `Aggiungi ${count(amount)} spade`}
                onClick={() => context.onSwords(plan.swords + amount)}><Plus size={18} /></button>
            </div>
          ) : (
            <span className="equipment-purchase">
              <button
                className="equipment-purchase-button"
                type="button"
                disabled={!canBuy}
                title={blocked ? "Acquisto fermo finché il debito non è saldato" : `${formatCurrency(price)} l'una, al prezzo di oggi`}
                onClick={() => context.onSwords(plan.swords + amount)}
              >
                Acquista {amount === 1 ? "1 spada" : `${count(amount)} spade`} {"·"}{" "}
                <span className="equipment-purchase-price">{formatCurrency(amount * price)}</span>
              </button>
              <button
                className="equipment-purchase-quantity"
                type="button"
                disabled={amounts.length === 1}
                aria-label={quantityLabel}
                onClick={cycleQuantity}
              >
                {multiplier}
              </button>
            </span>
          )}
        </div>
      </section>
    </div>
  );
}
