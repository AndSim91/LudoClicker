import { getUpgradeEffectTotal } from "../content/upgrades";
import { GAME_CONFIG } from "./config";
import {
  addLegendaryEncounters,
  createAcquiredContacts,
  getCouncilBoost,
  getLegendaryAppearanceChance,
  getLegendaryEncounterMultiplier,
  getOrdinaryRarityChances,
  getPipelineLegendaryCount,
  mergeAcquiredContacts,
} from "./contacts";
import { addToContactPool } from "./historyArchive";
import { sampleBinomial } from "./memberGroups";
import { nextRandom } from "./random";
import type { GameState } from "./types";

/** Le visite avanzate di Legend possono dare milioni di contatti in un solo evento. */
export function addNarrativeContacts(state: GameState, count: number, now: number): GameState {
  if (count <= 0) return state;
  let next = state;
  let remaining = count;
  function addPeople(amount: number, forceLegendary = false) {
    const acquired = createAcquiredContacts(next, amount, "collaborator", now,
      forceLegendary ? { forcedRarity: "legendary" } : undefined);
    remaining -= amount;
    next = {
      ...next,
      randomSeed: acquired.nextSeed,
      contacts: mergeAcquiredContacts(next.contacts, acquired.contacts),
      legendaryCollaborators: addLegendaryEncounters(next.legendaryCollaborators, acquired.contacts),
    };
    return acquired.contacts;
  }

  // Mantieni le prime schede e tutti i tiri con il bonus iniziale del Consiglio.
  do {
    addPeople(Math.min(remaining, GAME_CONFIG.materialAvailableContactsLimit));
  } while (remaining > 0 && getCouncilBoost(next) > 0);
  if (remaining === 0) return next;

  // Il numero di tiri ordinari prima del prossimo Leggendario è geometrico.
  // Dopo ogni incontro la probabilità cambia e il profilo non è più disponibile.
  const baseChance = getLegendaryAppearanceChance() *
    (1 + getUpgradeEffectTotal(state.upgrades, "legendaryAppearanceBonus"));
  let ordinary = 0;
  let fallback = 0;
  while (remaining > 0) {
    const chance = baseChance * getLegendaryEncounterMultiplier(next, getPipelineLegendaryCount(next));
    const [roll, seed] = nextRandom(next.randomSeed);
    const skipped = Math.min(remaining, Math.floor(Math.log1p(-roll) / Math.log1p(-chance)));
    next = { ...next, randomSeed: seed };
    ordinary += skipped;
    remaining -= skipped;
    if (remaining === 0) break;
    const [person] = addPeople(1, true);
    if (!person.specialProfileId) {
      // Esauriti i profili, ogni altro tiro leggendario diventa un Ultra Raro.
      const [extra, after] = sampleBinomial(remaining, chance, next.randomSeed);
      fallback = extra;
      ordinary += remaining - extra;
      next = { ...next, randomSeed: after };
      break;
    }
  }

  const { ultraRare, rareShare } = getOrdinaryRarityChances(state.collaborators.length);
  const [ultra, afterUltra] = sampleBinomial(ordinary, ultraRare, next.randomSeed);
  const [rare, afterRare] = sampleBinomial(ordinary - ultra, rareShare, afterUltra);
  let pool = next.availableContactPool;
  const common = ordinary - ultra - rare;
  if (common) pool = addToContactPool(pool, "collaborator", "common", common);
  if (rare) pool = addToContactPool(pool, "collaborator", "rare", rare);
  if (ultra + fallback) pool = addToContactPool(pool, "collaborator", "ultra-rare", ultra + fallback);
  return { ...next, randomSeed: afterRare, availableContactPool: pool };
}
