import { SEAL_SIZE, TEAM_SIZE } from "../../game/cthulhuRitual";
import { getAthleteWeapon } from "../../game/athleteStats";
import { getChallengers } from "../../game/openRoster";
import type { CthulhuTiming, GameState } from "../../game/types";

export const TIMING_TEXT: Record<CthulhuTiming, string> = {
  perfect: "Perfetto", good: "Bene", early: "In anticipo", late: "In ritardo", miss: "Mancato",
};

const waves = ["La chiamata", "La tempesta", "Il ruggito", "L’ultima onda"];

export function ritualCues(
  state: Pick<GameState, "contacts" | "collaborators" | "upgrades" | "network">,
  ids: string[],
) {
  const members = state.contacts.filter((person) => ids.includes(person.id));
  const team = getChallengers(state, members);
  return Array.from({ length: SEAL_SIZE }, (_, index) => {
    const wave = Math.floor(index / TEAM_SIZE);
    const phase = waves[wave];
    if (wave === 3) return {
      name: "I sei dell’Ordine", phase,
      branch: "Doppia spada corta" as const, active: undefined,
    };
    const position = index % TEAM_SIZE;
    const active = wave === 1 ? TEAM_SIZE - 1 - position : position;
    const id = ids[active];
    const athlete = team.find((person) => person.id === id);
    if (!athlete) return { phase, active, name: "Ordine", branch: "Spada Lunga" as const };
    const preferences = members.find((person) => person.id === id)?.formBranchPreferences;
    const branch = getAthleteWeapon(athlete.forms, preferences);
    return { name: athlete.name, phase, active, branch };
  });
}
