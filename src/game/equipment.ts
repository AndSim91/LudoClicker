import { GAME_CONFIG } from "./config";
import { getSpendableEuros } from "./debt";
import { getUpgradeEffectTotal } from "../content/upgrades";
import { roundCurrency } from "./economy";
import { withFunds } from "./fundsHistory";
import { getOfficialSwordUnitCost, recordLightInflationPurchase } from "./lightInflation";
import type { GameState, Statistics, UpgradeLevels } from "./types";

type EquipmentState = GameState["equipment"];
export type EquipmentAutomaticRepairTarget = "wear" | "sword";
const WORK_EPSILON = 1e-9;

function clampCount(value: number, maximum: number) {
  return Math.min(maximum, Math.max(0, Math.floor(value)));
}

export function getPlannedEquipmentWear(
  upgrades: UpgradeLevels,
  baseWear: number,
): number {
  const reduction = Math.min(
    GAME_CONFIG.equipmentMaximumUpgradeWearReduction,
    getUpgradeEffectTotal(upgrades, "equipmentWearReduction"),
  );
  return Math.max(0, baseWear * (1 - reduction));
}

export function getEffectiveDamagedSwords(equipment: EquipmentState): number {
  return clampCount(equipment.damagedSwords ?? 0, equipment.totalSwords);
}

export function getReservedSwords(equipment: EquipmentState): number {
  return Math.max(
    0,
    equipment.totalSwords - getEffectiveDamagedSwords(equipment) - equipment.availableSwords,
  );
}

export function getAvailableSwords(equipment: EquipmentState): number {
  return Math.max(
    0,
    Math.min(
      equipment.availableSwords,
      equipment.totalSwords - getEffectiveDamagedSwords(equipment),
    ),
  );
}

export function getEquipmentMaintenanceCost(equipment: EquipmentState): number {
  return getEffectiveDamagedSwords(equipment) * GAME_CONFIG.equipmentDamagedSwordRepairCost +
    Math.ceil(Math.max(0, equipment.wear)) * GAME_CONFIG.equipmentMaintenanceCostPerLoad;
}

export function getEquipmentMinimumMaintenanceCost(equipment: EquipmentState): number {
  if (getEffectiveDamagedSwords(equipment) > 0) {
    return GAME_CONFIG.equipmentDamagedSwordRepairCost;
  }
  return equipment.wear > 0 && getAvailableSwords(equipment) > 0
    ? GAME_CONFIG.equipmentMaintenanceCostPerLoad
    : 0;
}

/** Preventivo della riparazione manuale, usato anche per l'addebito. */
export type EquipmentRepairStatus =
  | { kind: "none" | "blocked" }
  | { kind: "short"; minimum: number; availableEuros: number; missing: number }
  | {
      kind: "full" | "partial";
      repairedSwords: number;
      repairedWear: number;
      amount: number;
      fullCost: number;
      availableEuros: number;
      remainingEuros: number;
    };

export function getEquipmentRepairStatus(
  equipment: EquipmentState,
  euros: number,
  mode: "manual" | "plan" = "manual",
): EquipmentRepairStatus {
  const damagedSwords = getEffectiveDamagedSwords(equipment);
  if (damagedSwords === 0 && equipment.wear <= 0) return { kind: "none" };
  if (damagedSwords === 0 && getAvailableSwords(equipment) <= 0) return { kind: "blocked" };
  const fullCost = getEquipmentMaintenanceCost(equipment);
  const minimum = mode === "plan" ? fullCost : getEquipmentMinimumMaintenanceCost(equipment);
  const availableEuros = roundCurrency(euros);
  if (availableEuros < minimum) {
    return { kind: "short", minimum, availableEuros, missing: roundCurrency(minimum - availableEuros) };
  }

  // Prima le spade rotte. Solo dopo l'ultima si può spendere per l'usura.
  const swordCost = GAME_CONFIG.equipmentDamagedSwordRepairCost;
  const pointCost = GAME_CONFIG.equipmentMaintenanceCostPerLoad;
  const repairedSwords = Math.min(damagedSwords, Math.floor(availableEuros / swordCost));
  const swordExpense = repairedSwords * swordCost;
  const repairedWear = repairedSwords < damagedSwords
    ? 0
    : Math.min(Math.ceil(equipment.wear), Math.floor((availableEuros - swordExpense) / pointCost));
  const amount = swordExpense + repairedWear * pointCost;
  return {
    kind: amount < fullCost ? "partial" : "full",
    repairedSwords,
    repairedWear,
    amount,
    fullCost,
    availableEuros,
    remainingEuros: roundCurrency(availableEuros - amount),
  };
}

export function synchronizeEquipmentAvailability(equipment: EquipmentState): EquipmentState {
  const totalSwords = Math.max(0, Math.floor(equipment.totalSwords));
  const damagedSwords = clampCount(equipment.damagedSwords ?? 0, totalSwords);
  return {
    ...equipment,
    totalSwords,
    damagedSwords,
    wear: Math.max(0, Number.isFinite(equipment.wear) ? equipment.wear : 0),
    availableSwords: clampCount(
      equipment.availableSwords,
      totalSwords - damagedSwords,
    ),
  };
}

export function reserveSwords(
  equipment: EquipmentState,
  requiredSwords: number,
): EquipmentState | undefined {
  const required = Math.max(0, Math.floor(requiredSwords));
  const available = getAvailableSwords(equipment);
  if (available < required) return undefined;
  return synchronizeEquipmentAvailability({
    ...equipment,
    availableSwords: available - required,
  });
}

export function releaseSwords(
  equipment: EquipmentState,
  releasedSwords: number,
): EquipmentState {
  return synchronizeEquipmentAvailability({
    ...equipment,
    availableSwords: equipment.availableSwords + Math.max(0, Math.floor(releasedSwords)),
  });
}

export function applyEquipmentWear(
  equipment: EquipmentState,
  wearDelta: number,
  maximumNewlyDamagedSwords = Number.POSITIVE_INFINITY,
): EquipmentState {
  const synchronized = synchronizeEquipmentAvailability(equipment);
  const totalLoad = Math.max(0, synchronized.wear + wearDelta);
  if (wearDelta <= 0) return { ...synchronized, wear: totalLoad };

  const healthySwords = synchronized.totalSwords - synchronized.damagedSwords;
  const newlyDamagedSwords = Math.min(
    healthySwords,
    Math.max(0, Math.floor(maximumNewlyDamagedSwords)),
    Math.floor(totalLoad / GAME_CONFIG.equipmentBreakLoad),
  );
  return synchronizeEquipmentAvailability({
    ...synchronized,
    wear: totalLoad - newlyDamagedSwords * GAME_CONFIG.equipmentBreakLoad,
    damagedSwords: synchronized.damagedSwords + newlyDamagedSwords,
    availableSwords: synchronized.availableSwords - newlyDamagedSwords,
  });
}

export function completeEquipmentUse(
  equipment: EquipmentState,
  usedSwords: number,
  addedLoad: number,
): EquipmentState {
  const released = releaseSwords(equipment, usedSwords);
  return applyEquipmentWear(released, addedLoad, usedSwords);
}

export function applySwordDamage(
  equipment: EquipmentState,
  damagedSwordsDelta: number,
): EquipmentState {
  const synchronized = synchronizeEquipmentAvailability(equipment);
  const newlyDamagedSwords = Math.min(
    synchronized.totalSwords - synchronized.damagedSwords,
    Math.max(0, Math.floor(damagedSwordsDelta)),
  );
  return synchronizeEquipmentAvailability({
    ...synchronized,
    damagedSwords: synchronized.damagedSwords + newlyDamagedSwords,
    availableSwords: synchronized.availableSwords - newlyDamagedSwords,
  });
}

export function repairDamagedSwords(
  equipment: EquipmentState,
  repairedSwords: number,
): EquipmentState {
  const synchronized = synchronizeEquipmentAvailability(equipment);
  const repaired = Math.min(
    synchronized.damagedSwords,
    Math.max(0, Math.floor(repairedSwords)),
  );
  return synchronizeEquipmentAvailability({
    ...synchronized,
    damagedSwords: synchronized.damagedSwords - repaired,
    availableSwords: synchronized.availableSwords + repaired,
  });
}

export function getEquipmentAutomaticRepairTarget(
  equipment: EquipmentState,
): EquipmentAutomaticRepairTarget | undefined {
  if (equipment.wear > 0 && getAvailableSwords(equipment) > 0) return "wear";
  if (getEffectiveDamagedSwords(equipment) > 0) return "sword";
  return undefined;
}

export function getEquipmentAutomaticRepairUnitCost(
  target: EquipmentAutomaticRepairTarget,
): number {
  const manualCost = target === "wear"
    ? GAME_CONFIG.equipmentMaintenanceCostPerLoad
    : GAME_CONFIG.equipmentDamagedSwordRepairCost;
  return roundCurrency(manualCost * GAME_CONFIG.equipmentAutomaticCostFactor);
}

export function repairEquipment(
  equipment: EquipmentState,
  repairWork: number,
  availableEuros = Number.POSITIVE_INFINITY,
  swordRepairWork: number = GAME_CONFIG.equipmentSwordRepairWork,
  preserveRemainingWork = false,
): {
  equipment: EquipmentState;
  repairedWear: number;
  repairedSwords: number;
  restoredCondition: number;
  eurosSpent: number;
  remainingWork: number;
} {
  let nextEquipment = synchronizeEquipmentAvailability(equipment);
  let remainingWork = Math.max(0, repairWork);
  let remainingEuros = Math.max(0, availableEuros);
  let eurosSpent = 0;
  let repairedSwords = 0;
  let repairedWear = 0;
  const swordCost = getEquipmentAutomaticRepairUnitCost("sword");
  const wearCost = getEquipmentAutomaticRepairUnitCost("wear");

  while (true) {
    const target = getEquipmentAutomaticRepairTarget(nextEquipment);
    if (!target) break;

    const workPerRepair = target === "wear"
      ? 1
      : Math.max(1, swordRepairWork);
    const unitCost = target === "wear" ? wearCost : swordCost;
    const maximumRepairs = target === "wear"
      ? Math.ceil(nextEquipment.wear)
      : nextEquipment.wear > 0
        ? 1
        : nextEquipment.damagedSwords;
    const repairCount = Math.min(
      maximumRepairs,
      Math.floor((remainingWork + WORK_EPSILON) / workPerRepair),
      Math.floor((remainingEuros + WORK_EPSILON) / unitCost),
    );
    if (repairCount <= 0) break;

    remainingWork = Math.max(0, remainingWork - repairCount * workPerRepair);
    const spent = roundCurrency(repairCount * unitCost);
    remainingEuros = roundCurrency(remainingEuros - spent);
    eurosSpent = roundCurrency(eurosSpent + spent);

    if (target === "wear") {
      repairedWear += repairCount;
      nextEquipment = applyEquipmentWear(nextEquipment, -repairCount);
    } else {
      repairedSwords += repairCount;
      nextEquipment = repairDamagedSwords(nextEquipment, repairCount);
    }
  }

  const remainingTarget = getEquipmentAutomaticRepairTarget(nextEquipment);
  const hasRemainingRepairs = nextEquipment.wear > 0 || nextEquipment.damagedSwords > 0;
  if (!preserveRemainingWork && (!hasRemainingRepairs || (
    remainingTarget !== undefined &&
    remainingEuros + WORK_EPSILON < getEquipmentAutomaticRepairUnitCost(remainingTarget)
  ))) {
    remainingWork = 0;
  }
  return {
    equipment: nextEquipment,
    repairedWear,
    repairedSwords,
    restoredCondition:
      repairedWear + repairedSwords * GAME_CONFIG.equipmentBreakLoad,
    eurosSpent,
    remainingWork,
  };
}

/** Una spada rotta tornata disponibile vale un punto. La sola usura è prevenzione. */
export function recordSwordRepairs(statistics: Statistics, repairedSwords: number): Statistics {
  return repairedSwords > 0
    ? { ...statistics, maintenanceCompleted: statistics.maintenanceCompleted + repairedSwords }
    : statistics;
}

export function repairLabel(swords: number, wear: number): string {
  const details = [
    swords && `${swords} ${swords === 1 ? "spada" : "spade"}`,
    wear && `${wear} pt di usura`,
  ].filter(Boolean);
  return `Riparazione · ${details.join(" e ")}`;
}

export function maintainEquipment(state: GameState): GameState {
  const repair = getEquipmentRepairStatus(state.equipment, state.school.euros);
  if (repair.kind !== "full" && repair.kind !== "partial") return state;
  const { repairedSwords, repairedWear, remainingEuros } = repair;
  const equipment = repairDamagedSwords(state.equipment, repairedSwords);

  return {
    ...state,
    school: withFunds(state.school, remainingEuros, "repair", repairLabel(repairedSwords, repairedWear)),
    equipment: applyEquipmentWear(equipment, -repairedWear),
    statistics: recordSwordRepairs(state.statistics, repairedSwords),
  };
}

export function getOfficialSwordPurchaseCost(state: GameState, amount: number): number {
  return roundCurrency(getOfficialSwordUnitCost(state) * amount);
}

export function buyOfficialSword(state: GameState, rawAmount = 1): GameState {
  const amount = Math.floor(rawAmount);
  const totalCost = getOfficialSwordPurchaseCost(state, amount);
  const totalSwords = state.equipment.totalSwords + amount;
  const availableSwords = state.equipment.availableSwords + amount;
  if (
    !Number.isSafeInteger(amount) ||
    amount <= 0 ||
    !Number.isFinite(totalCost) ||
    !Number.isSafeInteger(totalSwords) ||
    !Number.isSafeInteger(availableSwords) ||
    getSpendableEuros(state) < totalCost
  ) return state;
  return {
    ...state,
    school: withFunds(state.school, roundCurrency(state.school.euros - totalCost),
      "swords", `Acquisto · ${amount} ${amount === 1 ? "spada" : "spade"}`),
    equipment: synchronizeEquipmentAvailability({
      ...state.equipment,
      totalSwords,
      availableSwords,
    }),
    lightInflation: recordLightInflationPurchase(state.lightInflation, amount, state.equipment.totalSwords),
  };
}
