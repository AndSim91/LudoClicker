import { MAX_SEAL_FACTOR } from "../../game/cthulhuRitual";
import { CTHULHU, type Challenger } from "../../game/cthulhu";
import type { CthulhuResult } from "../../game/types";

export const FRONTS = { arena: "Arena", style: "Stile" } as const;
export type Front = keyof typeof FRONTS;

export function waitingLabel(months: number) {
  return `Riprova tra ${months} ${months === 1 ? "mese" : "mesi"}`;
}

/** I risultati storici contengono solo i nomi. Non scegliere tra omonimi. */
export function previousTeam(athletes: Challenger[], last: CthulhuResult) {
  if (last.teamIds) return last.teamIds.filter((id) => athletes.some((person) => person.id === id));
  return last.team.flatMap((name) => {
    const matches = athletes.filter((athlete) => athlete.name === name);
    return matches.length === 1 && last.team.indexOf(name) === last.team.lastIndexOf(name)
      ? [matches[0].id] : [];
  });
}

export const TEAM_COLORS = ["#6ad5ff", "#ffae6d", "#8effd6", "#f5cf72", "#d9b3ff", "#63ceff"];

// Coordinate del molo condivise con le sei scie che alimentano il sigillo.
export const BATTLE_FORMATION = TEAM_COLORS.map((saber, i) => ({
  saber,
  x: (i - 2.5) * 86,
  y: 440 + Math.abs(i - 2.5) * 12,
  side: i < 3 ? -1 : 1,
  scale: 1.15,
}));

// La soglia cade dentro una fascia, lontano dagli estremi. La posizione è
// volutamente approssimativa e non rappresenta una probabilità di vittoria.
const OMENS = [
  "Un sussurro lontano", "Un'eco debole", "Un'eco debole",
  "Un fremito", "Le acque si agitano", "Le acque si agitano",
  "La marea sale", "La marea sale", "L’abisso trema", "L’abisso trema",
];

export function getOmen(total: number) {
  const strength = (Math.max(0, total) * MAX_SEAL_FACTOR / CTHULHU.score) ** 2;
  const band = Math.min(OMENS.length - 1, Math.floor(OMENS.length * strength / (strength + .8)));
  return { label: OMENS[band], position: 5 + band * 10 };
}
