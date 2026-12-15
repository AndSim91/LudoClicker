import type { CthulhuTiming, GameState } from "./types";

export const TEAM_SIZE = 6;
export const PERFECT_MS = 100;
export const GOOD_MS = 220;
export const RECOVERY_MS = 680;

// Tre passaggi dei sei e due risposte corali. Il tempo è reale, indipendente
// dalla velocità del gestionale. Solo il ritmo si fa più serrato.
const beats = [
  1550, 1300, 1200, 1300, 1100, 1150,
  1250, 1050, 950, 1150, 900, 980,
  1050, 900, 850, 1000, 850, 800,
  1350, 1150,
];
export const SEAL_SIZE = beats.length;
export const beatDuration = (index: number) => beats[index];

export function judgeBeat(deltaMs: number | null): CthulhuTiming {
  if (deltaMs === null) return "miss";
  if (Math.abs(deltaMs) <= PERFECT_MS) return "perfect";
  if (Math.abs(deltaMs) <= GOOD_MS) return "good";
  return deltaMs < 0 ? "early" : "late";
}

export function validTimings(value: unknown): value is CthulhuTiming[] {
  return Array.isArray(value) && value.length <= SEAL_SIZE &&
    value.every((mark) => ["perfect", "good", "early", "late", "miss"].includes(mark));
}

export function playCthulhuBeat(state: GameState, index: number, deltaMs: number | null): GameState {
  const finale = state.finale;
  const ritual = finale?.ritual;
  if (!finale || !ritual || index !== ritual.timings.length || index >= SEAL_SIZE ||
      (deltaMs !== null && !Number.isFinite(deltaMs))) return state;
  const timings = [...ritual.timings, judgeBeat(deltaMs)];
  return { ...state, finale: { ...finale, ritual: { ...ritual, timings } } };
}

export const hitSeal = (mark: CthulhuTiming) => mark === "perfect" || mark === "good";

// Punti percentuali sulla preparazione di partenza, mai sulla potenza già modificata.
const HIT = 25;
const MISS = -5;
export const MAX_SEAL_FACTOR = (100 + HIT * SEAL_SIZE) / 100;
export function sealFactor(timings: readonly CthulhuTiming[]) {
  const percent = timings.reduce((value, mark) => value + (hitSeal(mark) ? HIT : MISS), 100);
  return percent / 100;
}
