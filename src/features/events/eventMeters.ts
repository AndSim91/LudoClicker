import { GAME_CONFIG } from "../../game/config";

export const POTENTIAL_LEVELS = ["Molto bassa", "Bassa", "Media", "Alta", "Altissima"] as const;

// At 100 points a sword breaks. Count the wear after equipment upgrades.
export function wearLevel(wear: number) {
  if (wear <= 0) return 0;
  const load = wear / GAME_CONFIG.equipmentBreakLoad;
  if (load <= 0.1) return 1;
  if (load <= 0.25) return 2;
  if (load <= 0.5) return 3;
  if (load < 1) return 4;
  return 5;
}
