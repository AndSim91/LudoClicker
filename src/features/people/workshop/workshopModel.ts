import { getEquipmentPreparedWorkMaximum } from "../../../content/upgrades";
import {
  getAvailableSwords,
  getEffectiveDamagedSwords,
  getEquipmentAutomaticRepairTarget,
  getEquipmentAutomaticRepairUnitCost,
} from "../../../game/equipment";
import type { GameState } from "../../../game/types";

type WorkshopState = Pick<GameState, "equipment" | "school" | "upgrades" | "automation">;

// La riga di attività e il disegno condividono la scelta del lavoro fatta dal gioco.
export function workshopStatus(state: WorkshopState) {
  const { equipment, school, automation } = state;
  const available = getAvailableSwords(equipment);
  const damaged = getEffectiveDamagedSwords(equipment);
  const target = getEquipmentAutomaticRepairTarget(equipment);
  const maximum = getEquipmentPreparedWorkMaximum(state);
  const prepared = Math.min(maximum, Math.max(0, automation.equipmentPreparedWork ?? 0));

  function task() {
    if (target) {
      return school.euros < getEquipmentAutomaticRepairUnitCost(target) ? "unfunded" : target;
    }
    // Anche con tutte le spade in uso l'automazione riempie il banco.
    if (prepared < maximum) return "prepare";
    if (equipment.totalSwords > 0 && !available) return "waiting";
    return maximum > 0 ? "full" : "order";
  }

  return { task: task(), available, damaged, maximum, prepared } as const;
}

function repairPhase(progress: number): "open" | "battery" | "solder" | "test" {
  if (progress < 30) return "open";
  if (progress < 56) return "battery";
  if (progress < 78) return "solder";
  return "test";
}

export function workshopSetup(state: WorkshopState, idle: boolean, progress = 0) {
  const { task, available, maximum, prepared } = workshopStatus(state);
  const u = state.upgrades;
  const supplier = !!u["official-supplier"];
  // Le cinque sedi rappresentano le spade libere. Quella in manutenzione è già sul tavolo.
  const stored = available - Number(!idle && task === "wear");
  return {
    supplier,
    tester: !!u["pre-event-check"],
    kit: !!u["maintenance-kit"],
    rollup: !!u["wave-rollup"],
    bench: !!u["organized-rack"],
    parts: !!u["essential-parts"],
    checklist: !!u.checklist,
    register: !!u["equipment-register"],
    complete: !!u["all-fixed"],
    jukebox: !!u.jukebox,
    stock: Math.max(0, Math.min(supplier ? 5 : 2, stored)),
    cells: maximum > 0 ? Math.floor((5 * prepared) / maximum) : 0,
    task: idle ? ("empty" as const) : task,
    phase: repairPhase(task === "sword" ? progress : 0),
  } as const;
}

export type WorkshopSetup = ReturnType<typeof workshopSetup>;
