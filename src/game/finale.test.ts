import { describe, expect, it } from "vitest";
import { CONSTELLATION_SLOTS, getLitStars, STAR_SCHOOLS } from "../content/constellation";
import { getSecretLegendaryProfile, SECRET_LEGENDARY_IDS } from "../content/secretLegendaries";
import { getFinaleRequirements, getFinaleState, isOrdineCompletoUnlocked, refreshFinaleUnlocked } from "./finale";
import { createInitialState } from "./initialState";
import { createFinaleGame } from "./testing/finale";

describe("accesso al torneo segreto", () => {
  it("lights a symmetrical section at every prestige and keeps the full symbol afterwards", () => {
    expect(Array.from({ length: 9 }, (_, i) => getLitStars(i))).toEqual([1, 4, 6, 10, 13, 17, 21, 25, 25]);
    expect(STAR_SCHOOLS).toHaveLength(CONSTELLATION_SLOTS.length);
    CONSTELLATION_SLOTS.forEach(([, x, y], i) => {
      const mirror = CONSTELLATION_SLOTS.findIndex(([, a, b]) => a === 184 - x && b === y);
      expect(STAR_SCHOOLS[i]).toBe(STAR_SCHOOLS[mirror]);
    });
  });

  it("counts the mother school and unlocks the challenge at the eighth school", () => {
    expect(getFinaleRequirements(createInitialState(1_000))).toEqual({
      schools: 0, stars: 1, secretLegendaries: 0, unlocked: false,
    });
    const locked = createFinaleGame(6);
    expect(getFinaleRequirements(locked)).toEqual({ schools: 6, stars: 21, secretLegendaries: 24, unlocked: false });
    expect(refreshFinaleUnlocked(locked, 5_000)).toBe(locked);
    const unlocked = createFinaleGame(7);
    expect(getFinaleRequirements(unlocked)).toEqual({ schools: 7, stars: 25, secretLegendaries: 24, unlocked: true });
    expect(getFinaleRequirements(createFinaleGame(26))).toMatchObject({ stars: 25, unlocked: true });
    const stamped = refreshFinaleUnlocked(unlocked, 5_000);
    expect(getFinaleState(stamped)).toEqual({ completato: false, sbloccatoAt: 5_000 });
    expect(refreshFinaleUnlocked(stamped, 9_000)).toBe(stamped);
  });

  it.each(SECRET_LEGENDARY_IDS)("requires the complete Ludodex entry of %s", (id) => {
    const state = createFinaleGame();
    if (getSecretLegendaryProfile(id).recruitment === "never") {
      state.network.secretLegendaries[id].defeats = 0;
    } else {
      delete state.legendaryCollaborators.retainedProgress[id];
    }
    expect(getFinaleRequirements(state).secretLegendaries).toBe(23);
    expect(isOrdineCompletoUnlocked(state)).toBe(false);
  });
});
