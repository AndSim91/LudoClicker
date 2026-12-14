import { getOfficialStatsVisibilityTier, isCourseXUnlocked } from "../content/upgrades";
import { getAthleteTournamentStats, getNumericFormCount, hasCompletedFormOne, hasUnlockedOfficialStats } from "./athleteStats";
import { getSpendableEuros } from "./debt";
import { roundCurrency } from "./economy";
import { applySwordDamage } from "./equipment";
import { getGameMonthPosition } from "./eventCooldowns";
import { getFinaleState, isOrdineCompletoUnlocked } from "./finale";
import { getLevelForms, LEVEL_EXPERIENCE } from "./levelForms";
import { CTHULHU_MOMENT, FINALE_MOMENT } from "./moments";
import { getFormBonusMultiplier } from "./reputation";
import { getCollaboratorsByContactId } from "./runtimeIndexes";
import { addMessage } from "./stateUpdates";
import { simulateOpenFinal } from "./tournamentSimulation";
import type { Contact, CthulhuResult, FormId, GameState } from "./types";
import { discoverSecretUpgrade } from "./upgradeFlow";

export const CTHULHU = { score: 99_999, cost: 666, teamSize: 6, months: 6 } as const;

export interface Challenger {
  id: string;
  name: string;
  arena: number;
  style: number;
  visible: boolean;
  forms: readonly FormId[];
  experience: number;
}

type Roster = Pick<GameState, "contacts" | "collaborators" | "upgrades" | "network">;

/** L'anteprima calcola solo la preparazione, senza consumare numeri casuali. */
export function getChallengers(state: Roster, contacts: readonly Contact[] = state.contacts): Challenger[] {
  const staff = getCollaboratorsByContactId(state.collaborators);
  const x = isCourseXUnlocked(state.upgrades);
  const multiplier = getFormBonusMultiplier(state);
  const tier = getOfficialStatsVisibilityTier(state.upgrades);
  return contacts.flatMap((contact) => {
    const teacher = staff.get(contact.id);
    const forms = teacher?.forms ?? contact.forms;
    if (contact.status !== "enrolled" || !hasCompletedFormOne(forms)) return [];
    const { arena, style, tournamentExperience } = getAthleteTournamentStats(contact, forms, x, teacher, multiplier);
    return [{
      id: contact.id, name: `${contact.firstName} ${contact.lastName}`, arena, style,
      visible: hasUnlockedOfficialStats(forms, tier),
      forms, experience: tournamentExperience,
    }];
  });
}

export function scoreTeam(team: readonly Challenger[]) {
  // Si arrotonda solo la somma, per neutralizzare gli errori in virgola mobile sui pareggi.
  const sum = (field: "arena" | "style") =>
    Number(team.reduce((total, athlete) => total + athlete[field], 0).toFixed(8));
  const arena = sum("arena");
  const style = sum("style");
  return { arena, style };
}

/** I sei gareggiano insieme. Le Forme sono condivise, l'esperienza è la media dei sei. */
export function fightCthulhu(team: readonly Challenger[], seed: number) {
  const { arena, style } = scoreTeam(team);
  const forms = [...new Set(team.flatMap((person) => person.forms))];
  const experience = team.reduce((sum, person) => sum + Math.min(person.experience, 20), 0) / team.length;
  const { match, nextSeed } = simulateOpenFinal({
    id: "ordine", arenaPreparation: arena, stylePreparation: style,
    experience, knownFormIds: forms, numericForms: getNumericFormCount(forms),
  }, {
    id: "cthulhu", arenaPreparation: CTHULHU.score, stylePreparation: CTHULHU.score,
    experience: LEVEL_EXPERIENCE.chronicles, knownFormIds: getLevelForms("chronicles", "staff"), numericForms: 7,
  }, seed);
  const fronts = {
    arena: arena > CTHULHU.score && match.arenaScoreA > match.arenaScoreB,
    style: style > CTHULHU.score && match.styleScoreA > match.styleScoreB,
  };
  return { result: { arena, style, fronts, won: fronts.arena && fronts.style }, nextSeed };
}

export function monthsUntilChallenge(state: GameState, now: number): number {
  const deadline = state.finale?.cthulhu?.retryAtMonth;
  if (deadline === undefined) return 0;
  return Math.max(0, deadline - getGameMonthPosition(state, now));
}

export function challengeCthulhu(state: GameState, ids: string[], now: number): GameState {
  if (!Number.isFinite(now) || !Array.isArray(ids) || ids.length !== CTHULHU.teamSize ||
      state.moments.queue.length || !isOrdineCompletoUnlocked(state) ||
      monthsUntilChallenge(state, now) > 1e-9 || getSpendableEuros(state) < CTHULHU.cost) return state;

  const unique = new Set(ids);
  if (unique.size !== CTHULHU.teamSize) return state;
  const team = getChallengers(state, state.contacts.filter((person) => unique.has(person.id)));
  if (team.length !== CTHULHU.teamSize || new Set(team.map((person) => person.id)).size !== team.length) return state;

  const finale = getFinaleState(state);
  const previous = finale.cthulhu;
  const { result: score, nextSeed } = fightCthulhu(team, state.randomSeed);
  const firstVictory = score.won && !previous?.wins;
  const last: CthulhuResult = {
    ...score,
    team: team.map((person) => person.name),
    broken: score.won ? 0 : state.equipment.totalSwords - state.equipment.damagedSwords,
  };
  const next: GameState = {
    ...state,
    randomSeed: nextSeed,
    school: { ...state.school, euros: roundCurrency(state.school.euros - CTHULHU.cost) },
    equipment: score.won ? state.equipment : applySwordDamage(state.equipment, state.equipment.totalSwords),
    finale: {
      ...finale,
      sbloccatoAt: finale.sbloccatoAt ?? now,
      cthulhu: {
        attempts: (previous?.attempts ?? 0) + 1,
        wins: (previous?.wins ?? 0) + Number(score.won),
        retryAtMonth: getGameMonthPosition(state, now) + CTHULHU.months,
        last,
      },
    },
    moments: {
      seen: firstVictory && !state.moments.seen.includes(FINALE_MOMENT)
        ? [...state.moments.seen, FINALE_MOMENT] : state.moments.seen,
      queue: firstVictory ? [CTHULHU_MOMENT, FINALE_MOMENT] : [CTHULHU_MOMENT],
    },
  };
  if (!firstVictory || state.secretUpgradeDiscoveries.includes("divine-touch")) return next;
  return addMessage(discoverSecretUpgrade(next, "divine-touch"), now, "Percorso Segreto: ToccoDiGilo",
    "Avete respinto il Grande Antico. Tra i Percorsi Segreti è comparso ToccoDiGilo.",
    "positive", "focused", "progress");
}
