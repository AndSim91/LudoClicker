/** Posizioni nel tabellone, numerate da 1. I posti oltre gli iscritti restano vuoti. */
export function bracketSeedOrder(count: number): number[] {
  let seeds = [1, 2];
  while (seeds.length < count) {
    const pairSum = seeds.length * 2 + 1;
    seeds = seeds.flatMap((seed) => [seed, pairSum - seed]);
  }
  return seeds;
}
