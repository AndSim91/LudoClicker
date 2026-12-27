import { getEquipmentAutomaticRepairUnitCost } from "../../game/equipment";
import type { CollaboratorAssignment } from "../../game/types";
import { formatCurrency } from "../../shared/formatters";

const wear = formatCurrency(getEquipmentAutomaticRepairUnitCost("wear"));
const sword = formatCurrency(getEquipmentAutomaticRepairUnitCost("sword"));

export const ROLE_EXPENSES = {
  equipment: `Riparazioni automatiche · ${wear} per punto di usura, ${sword} per spada rotta`,
  events: "Gli eventi a pagamento scalano i fondi all’avvio",
};

export function roleExpenses(role: CollaboratorAssignment) {
  return role === "events" || role === "equipment" ? ROLE_EXPENSES[role] : null;
}
