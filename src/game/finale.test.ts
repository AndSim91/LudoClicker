import { describe, expect, it } from "vitest";

import { getSecretLegendariesRecruitedCount } from "../content/achievements";
import { SECRET_LEGENDARY_IDS } from "../content/secretLegendaries";
import { SPECIAL_COLLABORATORS } from "../content/specialCollaborators";
import {
  FINALE_REQUIRED_LEGENDARIES,
  FINALE_REQUIRED_SCHOOLS,
  FINALE_REQUIRED_SECRET_LEGENDARIES,
  getFinaleRequirements,
  getFinaleState,
  isOrdineCompletoUnlocked,
  refreshFinaleUnlocked,
} from "./finale";
import { createInitialState } from "./initialState";
import { foundSchool } from "./schoolProgressionFlow";
import type { GameState, SpecialCollaboratorId } from "./types";

const STANDARD_LEGENDARY_IDS = SPECIAL_COLLABORATORS.map((profile) => profile.id);
const SECRET_IDS = SECRET_LEGENDARY_IDS.slice(0, FINALE_REQUIRED_SECRET_LEGENDARIES);
const ALL_REQUIRED_IDS: SpecialCollaboratorId[] = [...STANDARD_LEGENDARY_IDS, ...SECRET_IDS];

function stateWithCounts(schools: number, enrolledIds: SpecialCollaboratorId[]): GameState {
  const state = createInitialState(1_000);
  return {
    ...state,
    network: { ...state.network, schoolCount: schools },
    legendaryCollaborators: {
      ...state.legendaryCollaborators,
      enrolledProfileIds: enrolledIds,
    },
  };
}

describe("finale «L'Ordine completo»", () => {
  it("starts locked in a new game", () => {
    const state = createInitialState(1_000);
    expect(getFinaleState(state)).toEqual({ completato: false });
    expect(isOrdineCompletoUnlocked(state)).toBe(false);
  });

  it("stays locked at 19 schools with 22 Leggendari and 14 Segreti", () => {
    const state = stateWithCounts(FINALE_REQUIRED_SCHOOLS - 1, ALL_REQUIRED_IDS);
    expect(getFinaleRequirements(state)).toMatchObject({
      schools: 19,
      legendaries: 22,
      secretLegendaries: 14,
      unlocked: false,
    });
    expect(isOrdineCompletoUnlocked(state)).toBe(false);
  });

  it("unlocks at 20 schools with 22 Leggendari and 14 Segreti", () => {
    const state = stateWithCounts(FINALE_REQUIRED_SCHOOLS, ALL_REQUIRED_IDS);
    expect(getFinaleRequirements(state)).toMatchObject({
      schools: 20,
      legendaries: 22,
      secretLegendaries: 14,
      unlocked: true,
    });
    expect(isOrdineCompletoUnlocked(state)).toBe(true);
  });

  it("stays locked at 20 schools with 21 Leggendari", () => {
    const state = stateWithCounts(FINALE_REQUIRED_SCHOOLS, ALL_REQUIRED_IDS.slice(0, FINALE_REQUIRED_LEGENDARIES - 1));
    expect(isOrdineCompletoUnlocked(state)).toBe(false);
  });

  it("counts the Segreti with the same function as the traguardo", () => {
    const state = stateWithCounts(FINALE_REQUIRED_SCHOOLS, ALL_REQUIRED_IDS);
    expect(getSecretLegendariesRecruitedCount(state)).toBe(FINALE_REQUIRED_SECRET_LEGENDARIES);
    const oneLess = stateWithCounts(
      FINALE_REQUIRED_SCHOOLS,
      [...STANDARD_LEGENDARY_IDS, ...SECRET_IDS.slice(0, FINALE_REQUIRED_SECRET_LEGENDARIES - 1)],
    );
    expect(getSecretLegendariesRecruitedCount(oneLess)).toBe(FINALE_REQUIRED_SECRET_LEGENDARIES - 1);
    expect(isOrdineCompletoUnlocked(oneLess)).toBe(false);
  });

  it("stamps the unlock once and leaves a locked game untouched", () => {
    const unlocked = stateWithCounts(FINALE_REQUIRED_SCHOOLS, ALL_REQUIRED_IDS);
    const stamped = refreshFinaleUnlocked(unlocked, 5_000);
    expect(stamped).not.toBe(unlocked);
    expect(getFinaleState(stamped)).toEqual({ completato: false, sbloccatoAt: 5_000 });
    expect(refreshFinaleUnlocked(stamped, 9_000)).toBe(stamped);

    const locked = stateWithCounts(FINALE_REQUIRED_SCHOOLS - 1, ALL_REQUIRED_IDS);
    expect(refreshFinaleUnlocked(locked, 5_000)).toBe(locked);
  });

  it("keeps the finale state when a new school is founded", () => {
    const state = stateWithCounts(19, ALL_REQUIRED_IDS);
    const founded = foundSchool(
      {
        ...state,
        finale: { completato: true, sbloccatoAt: 123 },
        tournaments: { ...state.tournaments, academyTitlesCurrentSchool: 1 },
      },
      { name: "Ordine delle Onde", city: "Roma" },
      10_000,
    );
    expect(founded.network.schoolCount).toBe(20);
    expect(getFinaleState(founded)).toEqual({ completato: true, sbloccatoAt: 123 });
  });
});
