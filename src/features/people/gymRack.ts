/**
 * The gym's rack swaps (13/10, concepts R1 + V2 + C2): every pair on the mat
 * stays 120–180 s, then walks to the rack and is replaced by a new pair. Uses Math.random on
 * purpose: nothing here touches the game state or its seeded RNG.
 */
export const GYM_LIFESPAN_MS: [number, number] = [120_000, 180_000];
/** On opening the page the clocks start already staggered, so nobody leaves together. */
export const GYM_FIRST_LIFESPAN_MS: [number, number] = [20_000, 180_000];
/** Pairs walking to each rack at the same time (13/10: the whole pair goes; 14/10: two racks from the Arena delle Onde). */
export const GYM_MAX_WALKING_PAIRS = 1;

export const between = (random: () => number, [min, max]: [number, number]) => min + random() * (max - min);
