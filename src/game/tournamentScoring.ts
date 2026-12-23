import type { TournamentLevel, TournamentMatch } from "./types";

/** Stima di gioco dai 12 punti non assegnati su 180 possibili agli Ander Games. */
const DOUBLE_HIT_CHANCE = 1 / 15;

export function usesPositioningPools(level: TournamentLevel): boolean {
  return level === "national" || level === "champions";
}

/** ITR §27. Il motore simula gli esiti degli assalti senza un cronometro. */
export function fightAssaults(
  level: TournamentLevel | undefined,
  stage: TournamentMatch["stage"],
  chanceA: number,
  roll: () => number,
) {
  const pool = stage === "group" || stage === "playoff";
  // La sfida isolata fuori torneo conserva la sua finale a tre punti.
  const target = level && (stage === "final" || usesPositioningPools(level)) ? 4 : 3;
  let arenaScoreA = 0;
  let arenaScoreB = 0;
  let doubleHits = 0;
  let assaults = "";
  function exchange() {
    const side = roll() < chanceA ? "a" : "b";
    if (side === "a") arenaScoreA += 1;
    else arenaScoreB += 1;
    assaults += side;
  }
  if (pool) {
    for (let i = 0; i < 3; i += 1) {
      if (roll() < DOUBLE_HIT_CHANCE) doubleHits += 1;
      else exchange();
    }
    // Uno spareggio deve dare un vincitore anche dopo tre assalti pari.
    if (stage === "playoff" && arenaScoreA === arenaScoreB) exchange();
  } else {
    while (arenaScoreA < target && arenaScoreB < target) {
      if (level && roll() < DOUBLE_HIT_CHANCE) doubleHits += 1;
      else exchange();
    }
  }
  return { arenaScoreA, arenaScoreB, doubleHits, assaults };
}
