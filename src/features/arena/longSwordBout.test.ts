import { describe, expect, it } from "vitest";
import { NOVICE, type PairProfiles } from "../people/athleteMotion";
import { POSES } from "../people/athletePoses";
import { HEAD_Y } from "../people/headCut";
import { applyBoutEvent, decisive, decisiveMs, LATERAL_CUT, planFinish, planWeaponMoves, startBoutView,
  STRIKES, type BoutAssault, type BoutEvent } from "./boutChoreography";
import { boutFrame } from "./boutFrame";

const stage = { left: 270, right: 370 };

describe("Guardia e fendente in gara", () => {
  it("raccorda le guardie di 6 e 7 senza spostare l'incrocio", () => {
    const pair: PairProfiles = [{ ...NOVICE, form: 6 }, { ...NOVICE, form: 7 }];
    const attack = applyBoutEvent(startBoutView(), {
      type: "move", t: 0, ms: 300, steps: [8, 2], action: { attacker: "a", kind: "cross", height: 101 },
    });
    const back = applyBoutEvent(attack, { type: "move", t: 300, ms: 240, recovery: 1, steps: [0, 0] });
    const start = boutFrame(stage, pair, attack, 0);
    expect(start.guardWeight).toEqual({ a: 1, b: 1 });
    const shape = (side: "a" | "b") => POSES.stance(side === "a" ? stage.left : stage.right, side === "a" ? 1 : -1,
      "attack", { form: side === "a" ? 6 : 7, hand: start.hands![side], tip: start.tips[side], guardWeight: start.guardWeight![side] });
    expect(shape("a").joined).toBe(false);
    expect(shape("b").lean).toBe(-15);
    expect(boutFrame(stage, pair, attack, .5).guardWeight).toEqual({ a: 0, b: .5 });
    const clash = boutFrame(stage, pair, attack, 1);
    expect(clash.contact?.y).toBeCloseTo(101);
    expect(clash.guardWeight).toBeUndefined();
    expect(boutFrame(stage, pair, back, .99).guardWeight?.a).toBeGreaterThan(.99);
    expect(boutFrame(stage, pair, back, .99).guardWeight?.b).toBeGreaterThan(.99);
  });

  it("la derivata resta una guardia da cui escono tutti i tagli", () => {
    const pair: PairProfiles = [{ ...NOVICE, form: 3 }, NOVICE];
    const guard = POSES.derivedGuard();
    expect(guard.shape.joined).toBe(true);
    expect(guard.angle).toBe(135);
    expect(guard.tip[1]).toBeGreaterThan(guard.hand[1]);
    expect(POSES.readyGuard(pair[0], 0).derived).toBe(true);
    expect(POSES.readyGuard(pair[0], 1).derived).toBe(false);
    expect(POSES.readyGuard({ ...pair[0], branch: "Staffa" }).derived).toBe(false);
    for (const strike of [...STRIKES, LATERAL_CUT]) {
      const view = applyBoutEvent(startBoutView(), {
        type: "move", t: 0, ms: 340, steps: [0, 4], action: { attacker: "a", kind: "finish",
          from: strike.from, lateral: "lateral" in strike, x: 369, y: strike.y },
      });
      const start = boutFrame(stage, pair, view, 0);
      expect(start.tips.a!.y).toBeCloseTo(guard.tip[1]);
      expect(start.hands!.a![0]).toBeCloseTo(stage.left + guard.hand[0]);
      const end = boutFrame(stage, pair, view, 1);
      expect(end.swords).toBeUndefined();
      // Nel laterale la punta prosegue oltre il fianco.
      const ratio = "lateral" in strike ? .88 : 1;
      const y = end.hands!.a![1];
      expect(y + ratio * (end.tips.a!.y - y)).toBeCloseTo(strike.y);
    }
  });

  it("rispetta la Forma estratta, il ramo e le tecniche di stile", () => {
    const plan: BoutAssault = { winner: "a", strike: STRIKES[0] };
    const pair: PairProfiles = [{ ...NOVICE, form: 6, repertoire: [6, 4, 3, 1] }, NOVICE];
    const draws = [0, .99];
    expect(planFinish(plan, pair, () => draws.shift()!).strike).toMatchObject({ headCut: 1 });
    expect(planFinish({ ...plan, moment: { name: "Disarmo", kind: "SAPD" } }, pair, () => 0).strike).toBe(plan.strike);
    for (const branch of ["Staffa", "Doppia spada corta"] as const) {
      expect(planFinish(plan, [{ ...pair[0], branch }, NOVICE], () => 0)).toBe(plan);
    }
  });

  it.each([1, 4, 6] as const)("in Forma %s fa coincidere tocco e punta in entrambe le direzioni", form => {
    for (const winner of ["a", "b"] as const) {
      const i = winner === "a" ? 0 : 1;
      const pair: PairProfiles = [{ ...NOVICE, form }, { ...NOVICE, form }];
      const assault = planFinish({ winner, strike: STRIKES[2] }, pair, () => 0);
      const events: BoutEvent[] = [];
      const ms = decisiveMs(assault, false);
      decisive((t, e) => events.push({ ...e, t }), stage, 0, ms, assault);
      planWeaponMoves(events, () => .9);
      const held = events.filter(e => e.t <= ms).reduce(applyBoutEvent, startBoutView());
      const effect = held.effects.find(e => e.kind === "touch")!;
      const rest = events.reduce(applyBoutEvent, startBoutView());
      expect(events.filter(e => e.type === "point")).toHaveLength(1);
      for (const frame of [boutFrame(stage, pair, held), boutFrame(stage, pair, held, .8), boutFrame(stage, pair, rest, 0)]) {
        const tip = frame.tips[winner]!;
        expect(tip.y).toBeCloseTo(HEAD_Y);
        expect(effect).toMatchObject({ x: expect.closeTo(tip.x + frame.steps[i]), y: expect.closeTo(tip.y) });
        expect(frame.swords?.[winner]?.shape.joined).toBe(form === 1);
      }
    }
  });
});
