import { challengeCthulhu, playCthulhuBeat, resolveCthulhu } from "../cthulhu";
import { SEAL_SIZE } from "../cthulhuRitual";
import type { GameState } from "../types";
import { getSecretLegendaryProfile, SECRET_LEGENDARY_IDS } from "../../content/secretLegendaries";
import { addAdminMembers } from "../adminFlow";
import { FINALE_REQUIRED_SCHOOLS } from "../finale";
import { createInitialState } from "../initialState";
import { getReachedMomentKeys } from "../moments";

export function createFinaleGame(schools = FINALE_REQUIRED_SCHOOLS, now = 1_000) {
  const state = createInitialState(now, "Alex");
  state.network.schoolCount = schools;
  state.network.schools = Array.from({ length: schools }, (_, i) => ({
    name: `Ordine ${i + 1}`, city: `Città ${i + 1}`, fame: 1_000,
  }));
  for (const id of SECRET_LEGENDARY_IDS) {
    const external = getSecretLegendaryProfile(id).recruitment === "never";
    state.network.secretLegendaries[id] = { status: "external", defeats: 1, failedTrials: 0 };
    if (external) continue;
    state.legendaryCollaborators.encounteredProfileIds.push(id);
    state.legendaryCollaborators.retainedProgress[id] = {
      joinedAt: now, forms: [], instructorForms: [], technicianForms: [],
      formBranchPreferences: [], arenaBase: 100, styleBase: 100,
    };
  }
  state.moments.seen = getReachedMomentKeys(state);
  return state;
}

export function createChallengeGame(arena = 26_667, style = 26_667, now = 1_000) {
  const state = addAdminMembers(createFinaleGame(undefined, now), 8);
  state.randomSeed = 2;
  state.school.euros = 2_000;
  state.unlocks.forms = state.unlocks.tournaments = true;
  state.upgrades["talent-eye"] = 2;
  for (const contact of state.contacts.filter((person) => person.status === "enrolled")) {
    contact.forms = ["form-1"];
    contact.arenaBase = arena;
    contact.styleBase = style;
  }
  state.moments.seen = getReachedMomentKeys(state);
  return state;
}

/** Porta la squadra alla scena finale eseguendo davvero tutti i tocchi. */
export function completeChallenge(state: GameState, ids: string[], now: number) {
  let next = challengeCthulhu(state, ids, now);
  if (next === state) return state;
  for (let index = 0; index < SEAL_SIZE; index++) next = playCthulhuBeat(next, index, 0);
  return resolveCthulhu(next, now);
}
