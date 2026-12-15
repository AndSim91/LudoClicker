import { describe, expect, it } from "vitest";
import { scoreTeam, type Challenger } from "../game/cthulhu";
import { createChallengeGame } from "../game/testing/finale";
import { misuraCthulhu, squadraPronta } from "./cthulhu";
import { spesaReputazione } from "./giocatoreMedio";

function atleti(count: number, arena: number, style: number, prefix: string): Challenger[] {
  return Array.from({ length: count }, (_, i) => ({ id: prefix + i, arena: arena * 10, style: style * 10, forms: ["form-1"], experience: 0, visible: true, name: prefix + i }));
}

describe("potenziale dei sei atleti", () => {
  it("finds specialists outside the first six ranked by total", () => {
    const pool = [...atleti(6, 5000, 800, "A"), ...atleti(6, 800, 4900, "S")];
    const team = squadraPronta(pool)!;
    expect(new Set(team.map((a) => a.id)).size).toBe(6);
    expect(scoreTeam(team)).toEqual({ arena: 174000, style: 171000 });
  });

  it("rejects ties, incomplete teams and two independent winning rankings", () => {
    expect(squadraPronta(atleti(5, 4000, 4000, "A"))).toBeUndefined();
    expect(squadraPronta(atleti(6, 2777.775, 2777.775, "A"))).toBeUndefined();
    expect(squadraPronta([...atleti(6, 3100, 300, "A"), ...atleti(6, 0, 3340, "S")])).toBeUndefined();
    expect(squadraPronta(atleti(5000, 5000, 5, "A"))).toBeUndefined();
  });

  it("separates strength, collection, constellation and funds without launching a fight", () => {
    const state = createChallengeGame();
    state.network.schoolCount = 6;
    state.school.euros = 665;
    expect(misuraCthulhu(state)).toMatchObject({
      pronta: true, segretiCompleti: true, sbloccato: false, fondi: false,
    });
    expect(state.finale?.cthulhu).toBeUndefined();
    state.network.schoolCount = 10;
    state.school.euros = 666;
    const seed = state.randomSeed;
    const sample = misuraCthulhu(state);
    expect(sample).toMatchObject({ pronta: true, sbloccato: true, fondi: true, prove: 64 });
    expect(sample.vittorie).toBeGreaterThan(0);
    expect(sample.vittorie).toBeLessThan(64);
    expect(state.randomSeed).toBe(seed);
  });

  it("prioritises genetics then training for the athletes strategy", () => {
    const state = createChallengeGame();
    state.network.reputation = 53; // più i 2 punti dell'Accademico alla fondazione
    expect(spesaReputazione(state, "atleti").upgrades).toMatchObject({ genetics: 50, training: 5 });
  });
});
