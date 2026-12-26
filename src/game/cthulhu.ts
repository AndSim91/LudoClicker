import { withFunds } from "./fundsHistory";
import { getNumericFormCount } from "./athleteStats";
import { SEAL_SIZE, TEAM_SIZE, sealFactor } from "./cthulhuRitual";
import { getSpendableEuros } from "./debt";
import { roundCurrency } from "./economy";
import { applySwordDamage } from "./equipment";
import { getGameMonthPosition } from "./eventCooldowns";
import { getFinaleState, isOrdineCompletoUnlocked } from "./finale";
import { getLevelForms, LEVEL_EXPERIENCE } from "./levelForms";
import { CTHULHU_MOMENT, FINALE_MOMENT } from "./moments";
import { getChallengers, type Challenger } from "./openRoster";
import { addMessage } from "./stateUpdates";
import { simulateOpenFinal } from "./tournamentSimulation";
import type { CthulhuResult, CthulhuTiming, GameState } from "./types";
import { discoverSecretUpgrade } from "./upgradeFlow";

export const CTHULHU = { score: 999_999, cost: 666, teamSize: TEAM_SIZE, months: 6 } as const;

export { getChallengers, type Challenger } from "./openRoster";
export { playCthulhuBeat } from "./cthulhuRitual";

export function scoreTeam(team: readonly Challenger[]) {
  // Si arrotonda solo la somma, per neutralizzare gli errori in virgola mobile sui pareggi.
  const sum = (field: "arena" | "style") =>
    Number(team.reduce((total, athlete) => total + athlete[field], 0).toFixed(8));
  const arena = sum("arena");
  const style = sum("style");
  return { arena, style };
}

/** I sei gareggiano insieme. Le Forme sono condivise, l'esperienza è la media dei sei. */
export function fightCthulhu(team: readonly Challenger[], seed: number, timings: readonly CthulhuTiming[] = []) {
  const base = scoreTeam(team);
  const factor = sealFactor(timings);
  const arena = Number((base.arena * factor).toFixed(8));
  const style = Number((base.style * factor).toFixed(8));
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
  // Il resoconto e i confronti con la squadra precedente usano la preparazione di base.
  return { result: { ...base, fronts, won: fronts.arena && fronts.style }, nextSeed };
}

export function monthsUntilChallenge(state: GameState, now: number): number {
  const deadline = state.finale?.cthulhu?.retryAtMonth;
  if (deadline === undefined) return 0;
  return Math.max(0, deadline - getGameMonthPosition(state, now));
}

export function challengeCthulhu(state: GameState, ids: string[], now: number): GameState {
  if (!Number.isFinite(now) || !Array.isArray(ids) || ids.length !== CTHULHU.teamSize ||
      state.finale?.ritual || state.moments.queue.length || !isOrdineCompletoUnlocked(state) ||
      monthsUntilChallenge(state, now) > 1e-9 || getSpendableEuros(state) < CTHULHU.cost) return state;

  const unique = new Set(ids);
  if (unique.size !== CTHULHU.teamSize) return state;
  const team = getChallengers(state, state.contacts.filter((person) => unique.has(person.id)));
  if (team.length !== CTHULHU.teamSize || new Set(team.map((person) => person.id)).size !== team.length) return state;

  return {
    ...state,
    school: withFunds(state.school, roundCurrency(state.school.euros - CTHULHU.cost), "challenges", "Sfida a Cthulhu"),
    finale: { ...getFinaleState(state), ritual: { teamIds: [...ids], timings: [] } },
  };
}

export function resolveCthulhu(state: GameState, now: number): GameState {
  const ritual = state.finale?.ritual;
  if (!ritual || ritual.timings.length !== SEAL_SIZE || !Number.isFinite(now)) return state;
  const team = getChallengers(state, state.contacts.filter((person) => ritual.teamIds.includes(person.id)));
  const byId = new Map(team.map(person => [person.id, person]));
  if (byId.size !== CTHULHU.teamSize || ritual.teamIds.some(id => !byId.has(id))) {
    // Una formazione diventata indisponibile non deve bloccare la partita.
    return {
      ...state, finale: { ...getFinaleState(state), ritual: undefined },
      school: withFunds(state.school, roundCurrency(state.school.euros + CTHULHU.cost), "refunds", "Rimborso · Sfida a Cthulhu"),
    };
  }
  const finale = { ...getFinaleState(state), ritual: undefined };
  const previous = finale.cthulhu;
  const { result: score, nextSeed } = fightCthulhu(team, state.randomSeed, ritual.timings);
  const firstVictory = score.won && !previous?.wins;
  // Il calcolo mantiene l'ordine storico. Scene e richiamo riprendono invece i posti scelti sul molo.
  const last: CthulhuResult = {
    ...score,
    timings: ritual.timings,
    team: ritual.teamIds.map(id => byId.get(id)!.name),
    teamIds: [...ritual.teamIds],
    broken: score.won ? 0 : state.equipment.totalSwords - state.equipment.damagedSwords,
  };
  const next: GameState = {
    ...state,
    randomSeed: nextSeed,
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
      queue: [CTHULHU_MOMENT, ...(firstVictory ? [FINALE_MOMENT] : []), ...state.moments.queue],
    },
  };
  if (!firstVictory || state.secretUpgradeDiscoveries.includes("divine-touch")) return next;
  return addMessage(discoverSecretUpgrade(next, "divine-touch"), now, "Percorso Segreto: ToccoDiGilo",
    "Avete respinto il Grande Antico. Tra i Percorsi Segreti è comparso ToccoDiGilo.",
    "positive", "focused", "progress");
}
