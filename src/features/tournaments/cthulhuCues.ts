import { SEAL_SIZE, TEAM_SIZE } from "../../game/cthulhuRitual";
import type { CthulhuTiming } from "../../game/types";
import type { CthulhuLineup } from "./cthulhuLineup";

export const TIMING_TEXT: Record<CthulhuTiming, string> = {
  perfect: "Perfetto", good: "Bene", early: "In anticipo", late: "In ritardo", miss: "Mancato",
};

const waves = ["La chiamata", "La tempesta", "Il ruggito", "L’ultima onda"];

export function ritualCues(team: CthulhuLineup) {
  return Array.from({ length: SEAL_SIZE }, (_, index) => {
    const wave = Math.floor(index / TEAM_SIZE);
    const phase = waves[wave];
    if (wave === 3) return {
      name: "I sei dell’Ordine", phase,
      branch: "Doppia spada corta" as const, active: undefined,
    };
    const position = index % TEAM_SIZE;
    const active = wave === 1 ? TEAM_SIZE - 1 - position : position;
    const { name, profile } = team[active];
    return { name, phase, active, branch: profile.branch ?? "Spada Lunga" as const };
  });
}
