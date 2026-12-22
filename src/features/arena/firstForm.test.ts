import { describe, expect, it } from "vitest";
import { NOVICE, practiceProfile, type PairProfiles } from "../people/athleteMotion";
import { HEAD_CUT } from "../people/headCut";
import {
  applyBoutEvent, decisive, decisiveMs, FIRST_FORM_STRIKES, headStrike, OTTAVA, planFinish,
  startBoutView, STRIKES, type BoutAssault, type BoutEvent, type BoutSide,
} from "./boutChoreography";
import { bladeContact, boutFrame } from "./boutFrame";

const stage = { left: 270, right: 370 };
const mixed = practiceProfile(["form-1", "form-4-long"], "test");

function run(assault: BoutAssault, pair: PairProfiles) {
  const events: BoutEvent[] = [];
  const ms = decisiveMs(assault, false);
  decisive((t, e) => events.push({ ...e, t }), stage, 0, ms, assault);
  const at = (t: number) => {
    const view = events.filter(event => event.t <= t).reduce(applyBoutEvent, startBoutView());
    return boutFrame(stage, pair, view, t / ms);
  };
  const touch = events.find(event => event.type === "effect" && event.effect.kind === "touch");
  if (touch?.type !== "effect" || touch.effect.kind !== "touch") throw Error("Tocco mancante");
  expect(events.filter(event => event.type === "point")).toHaveLength(1);
  return { events, ms, at, touch: touch.effect };
}

describe("Colpi di Forma 1", () => {
  it("sceglie solo i quattro tagli di base quando estrae F1 e accelera il solo fendente di F1", () => {
    for (const strike of STRIKES) {
      const plan = planFinish({ strike, winner: "a" }, [mixed, NOVICE], () => .9);
      expect(FIRST_FORM_STRIKES).toContain(plan.strike);
      expect(plan.motionForm).toBe(1);
    }
    const duration = (form: 1 | 4 | 6) => decisiveMs({ winner: "a", strike: headStrike(form)! }, false);
    expect([duration(1), duration(4), duration(6)]).toEqual([784, 1620, 1165]);
    expect(HEAD_CUT[1].ms).toBe(2660);
  });

  for (const winner of ["a", "b"] as const) {
    const defender: BoutSide = winner === "a" ? "b" : "a";
    const i = winner === "a" ? 0 : 1;
    const dir = i ? -1 : 1;
    const pair = (other = NOVICE): PairProfiles => i ? [other, mixed] : [mixed, other];
    const rin = (name: string): BoutAssault => ({
      winner, strike: STRIKES[0], moment: { kind: "COM", name, motionForm: 1 },
    });

    it(`il Montante di ${winner} risale fino alla gamba`, () => {
      const { at, ms, touch } = run({ winner, strike: FIRST_FORM_STRIKES[2] }, pair());
      expect(at(ms * .78).tips[winner]!.y).toBeGreaterThan(touch.y);
      expect(touch.y).toBe(137);
      expect(at(ms).tips[winner]!.x + at(ms).steps[i]).toBeCloseTo(touch.x);
      expect(at(ms).tips[winner]!.y).toBeCloseTo(touch.y);
    });

    it(`la Settima di ${winner} gira dietro il busto e scende sul braccio`, () => {
      const { at, ms, touch } = run(rin("Settima"), pair());
      const turn = at(ms * .54).swords![winner]!;
      expect(turn.behind).toBe(true);
      expect(turn.hand[0]).toBeLessThan(0);
      expect(turn.tip[0]).toBeLessThan(turn.hand[0]);
      const end = at(ms);
      expect(end.swords![winner]!.angle).toBeGreaterThan(450);
      expect(end.tips[winner]!.x + end.steps[i]).toBeCloseTo(touch.x);
      expect(end.tips[winner]!.y).toBeCloseTo(110);
      expect(end.hands![winner]![1]).toBeLessThan(touch.y);
      expect(touch.x).toBe((i ? stage.left : stage.right) - 3 * dir);
    });

    it(`l'Ottava di ${winner} abbassa ogni tipo di luce prima di toccare il busto`, () => {
      for (const other of [NOVICE, practiceProfile(["form-3-double"], "b"), practiceProfile(["form-5-staff"], "b")]) {
        const { events, at, ms, touch } = run(rin("Ottava"), pair(other));
        const hits = events.filter(event => event.type === "effect" && event.effect.kind === "clash");
        expect(hits.map(e => e.t)).toEqual([OTTAVA.bind]);
        expect(at(OTTAVA.bind - 1).contact).toBeUndefined();
        const high = at(OTTAVA.bind);
        const low = at(OTTAVA.low - 1);
        for (const frame of [high, low]) {
          // Ricalcolo indipendente dai segmenti luminosi disegnati.
          const real = bladeContact({ ...frame, contact: undefined }, frame.profiles);
          expect(real?.x).toBeCloseTo(frame.contact!.x);
          expect(real?.y).toBeCloseTo(frame.contact!.y);
        }
        expect(low.tips[defender]!.y).toBeGreaterThan(high.tips[defender]!.y + 20);
        const end = at(ms);
        expect(end.contact).toBeUndefined();
        expect(end.hands![defender]![1]).toBeGreaterThan(touch.y + 5);
        expect(end.tips[defender]!.y).toBeGreaterThan(touch.y);
        const hand = end.hands![winner]!;
        const tip = end.tips[winner]!;
        expect(hand[0] + end.steps[i] + .88 * (tip.x - hand[0])).toBeCloseTo(touch.x);
        expect(tip.y).toBeCloseTo(116);
        expect(hand[1]).toBeCloseTo(tip.y);
      }
    });
  }
});
