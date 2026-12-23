/** Posizioni nel tabellone, numerate da 1. I posti oltre gli iscritti restano vuoti. */
export function bracketSeedOrder(count: number): number[] {
  let seeds = [1, 2];
  while (seeds.length < count) {
    const pairSum = seeds.length * 2 + 1;
    seeds = seeds.flatMap((seed) => [seed, pairSum - seed]);
  }
  return seeds;
}

/** Media Stile in millesimi, su tutti gli incontri disputati dall'inizio dei gironi. */
function styleThousandths({ total, count }: { total: number; count: number }): number {
  // I voti hanno al massimo tre decimali. Eliminiamo l'errore della somma prima del troncamento.
  return count ? Math.trunc(Math.round(total * 1_000) / count) : 0;
}

export function rankRoundLosers(
  eliminated: readonly string[],
  styleTotals: ReadonlyMap<string, { total: number; count: number }>,
  seeds: ReadonlyMap<string, number>,
): string[] {
  return [...eliminated].sort((a, b) =>
    styleThousandths(styleTotals.get(b)!) - styleThousandths(styleTotals.get(a)!) ||
    seeds.get(a)! - seeds.get(b)!,
  );
}
