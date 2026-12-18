import type { EquipmentRepairStatus } from "../../game/equipment";
import { formatCurrency, formatWholeCurrency } from "../../shared/formatters";

function money(value: number) {
  return Number.isInteger(value) ? formatWholeCurrency(value) : formatCurrency(value);
}

/** La scorciatoia e il pulsante nel menu descrivono lo stesso intervento. */
export function describeRepair(
  repair: EquipmentRepairStatus,
  damaged: number,
  wear: number,
  planning: boolean,
) {
  switch (repair.kind) {
    case "none":
      return { label: "Spade in ordine" };
    case "blocked":
      return { label: "Usura sulle spade in uso", hint: "Attendi che si liberi una spada." };
    case "short": {
      const target = planning ? "la riparazione completa" : damaged ? "una spada rotta" : "un punto di usura";
      return {
        label: `Servono ${money(repair.minimum)} per ${target}`,
        hint: `Hai ${money(repair.availableEuros)}. ${repair.missing === 1 ? "Manca" : "Mancano"} ${money(repair.missing)}.`,
      };
    }
    case "full":
    case "partial": {
      const { repairedSwords, repairedWear, amount } = repair;
      const price = money(amount);
      const action = planning ? "Programma riparazione" : repair.kind === "full" ? "Ripara tutto" : "Riparazione parziale";
      const label = `${action} · ${price}`;
      if (repair.kind === "full") return { label, price };

      const swords = repairedSwords === 1 ? "1 spada" : `${repairedSwords} spade`;
      const restored = [
        damaged && `Ripari ${swords}${repairedSwords < damaged ? ` su ${damaged}` : ""}.`,
        repairedWear && `Riduci l'usura di ${repairedWear} pt su ${Math.ceil(wear)}.`,
        wear > 0 && !repairedWear && "Usura invariata.",
      ].filter(Boolean).join(" ");
      return {
        label,
        price,
        hint: `Fondi insufficienti (${money(repair.availableEuros)} su ${money(repair.fullCost)}). ${restored} Saldo residuo ${money(repair.remainingEuros)}.`,
      };
    }
  }
}
