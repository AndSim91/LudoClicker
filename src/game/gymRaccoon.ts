import type { NarrativeEventDefinition } from "../content/narrativeEvents";

const RACCOON_CHANCE_MULTIPLIER = 0.75;

/** Fibonacci a partire da 1, 2, 3, 5. La prima visita ha zero visite precedenti. */
export function getRaccoonMultiplier(previousVisits = 0): number {
  let previous = 1;
  let current = 1;
  for (let visit = 0; visit < previousVisits; visit++) {
    const next = previous + current;
    if (!Number.isSafeInteger(next)) break;
    previous = current;
    current = next;
  }
  return current;
}

/**
 * Legend conserva il 75% della sua probabilità originale (0,75 / N).
 * Ripartiamo l'ultimo quarto del suo intervallo tra gli altri eventi
 * con lo stesso sorteggio, senza modificare le altre estrazioni.
 */
export function pickNarrativeEvent(eligible: readonly NarrativeEventDefinition[], roll: number) {
  const position = roll * eligible.length;
  const index = Math.floor(position);
  const picked = eligible[index];
  const fraction = position - index;
  if (picked.id !== "gym-raccoon" || fraction < RACCOON_CHANCE_MULTIPLIER || eligible.length === 1) {
    return picked;
  }

  const others = eligible.filter(event => event.id !== "gym-raccoon");
  const redistributed = (fraction - RACCOON_CHANCE_MULTIPLIER) / (1 - RACCOON_CHANCE_MULTIPLIER);
  return others[Math.floor(redistributed * others.length)];
}
