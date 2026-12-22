import { getCollaboratorBaseProductivity, getCollaboratorProductivity } from "../content/forms";
import { COLLABORATOR_MASTERY_LEVELS, getCollaboratorMasteryLevel } from "../content/mastery";
import { getUpgradeEffectTotal } from "../content/upgrades";
import { getReptileOrdinaryShare } from "./reptileSectors";
import type { Collaborator, CollaboratorMasteryRole, GameState } from "./types";

type Staff = Pick<GameState, "collaborators" | "upgrades">;
type Sector = { highestXp: number; legends: number };
const legendXp = COLLABORATOR_MASTERY_LEVELS.at(-1)!.minimumXp;

// Il gioco sostituisce la lista quando cambia un incarico o una Maestria.
// Un solo passaggio per tutta la squadra, anche con migliaia di collaboratori.
const sectors = new WeakMap<Staff["collaborators"], Map<CollaboratorMasteryRole, Sector>>();

function sectorOf(state: Staff, role: CollaboratorMasteryRole) {
  let index = sectors.get(state.collaborators);
  if (!index) {
    index = new Map();
    for (const person of state.collaborators) {
      const job = person.assignment;
      if (!job) continue;
      const xp = person.mastery?.[job] ?? 0;
      const sector = index.get(job) ?? { highestXp: 0, legends: 0 };
      sector.highestXp = Math.max(sector.highestXp, xp);
      if (xp >= legendXp) sector.legends++;
      index.set(job, sector);
    }
    sectors.set(state.collaborators, index);
  }
  return index.get(role);
}

export function getTutoringBonus(state: Staff, person: Collaborator) {
  const role = person.assignment;
  const bonus = getUpgradeEffectTotal(state.upgrades, "tutoringExperienceBonus");
  if (!role || !bonus) return 0;
  const highest = sectorOf(state, role)?.highestXp;
  return getCollaboratorMasteryLevel(highest) > getCollaboratorMasteryLevel(person.mastery?.[role])
    ? bonus : 0;
}

/** Il più esperto avanza al ritmo base. Durante un recupero lungo, il bonus
 * si interrompe al pareggio di grado e riprende se il collega sale di grado. */
export function advanceMastery(
  state: Staff, role: CollaboratorMasteryRole, xp: number, seconds: number, baseRate: number,
) {
  const bonus = getUpgradeEffectTotal(state.upgrades, "tutoringExperienceBonus");
  if (!bonus || xp >= legendXp) return xp + baseRate * seconds;
  const highest = sectorOf(state, role)?.highestXp ?? 0;
  if (xp >= highest) return xp + baseRate * seconds;

  let elapsed = 0;
  for (let grade = getCollaboratorMasteryLevel(highest); elapsed < seconds; grade++) {
    const next = COLLABORATOR_MASTERY_LEVELS[grade + 1];
    const end = next ? Math.min(seconds, (next.minimumXp - highest) / baseRate) : seconds;
    const duration = end - elapsed;
    const gap = Math.max(0, COLLABORATOR_MASTERY_LEVELS[grade].minimumXp - xp);
    const tutored = Math.min(duration, gap / (baseRate + bonus));
    xp += duration * baseRate + tutored * bonus;
    elapsed = end;
  }
  return xp;
}

export function getExcellenceBonus(state: Staff, person: Collaborator) {
  const role = person.assignment;
  const perLegend = getUpgradeEffectTotal(state.upgrades, "productivityPerLegend");
  if (!role || !perLegend) return 0;
  const count = sectorOf(state, role)?.legends ?? 0;
  const self = (person.mastery?.[role] ?? 0) >= legendXp ? 1 : 0;
  return Math.min(0.2, Math.max(0, count - self) * perLegend);
}

export function getWorkProductivity(state: Staff, person: Collaborator) {
  return getCollaboratorProductivity(person) * (1 + getExcellenceBonus(state, person));
}

/** Contatti dagli eventi e conversioni alle prove usano la rarità senza
 * il moltiplicatore personale di Maestria. Il bonus dei colleghi resta. */
export function getTeamBaseProductivity(state: Staff, role: "events" | "instructor") {
  return state.collaborators.reduce((total, person) => person.assignment === role
    ? total + getCollaboratorBaseProductivity(person) * (1 + getExcellenceBonus(state, person))
    : total, 0);
}

export function getInstructorWorkRate(state: GameState, person: Collaborator) {
  const bonus = person.assignment === "instructor" ? getExcellenceBonus(state, person) : 0;
  return getCollaboratorProductivity(person, "instructor") * (1 + bonus) *
    getReptileOrdinaryShare(state, "instructor");
}
