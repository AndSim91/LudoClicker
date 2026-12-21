import { describe, expect, it } from "vitest";
import { athleteProfile, NOVICE, specialty, type PairProfiles } from "../people/athleteMotion";
import { LIGHT_LENGTH } from "../people/athleteEquipment";
import { POSES } from "../people/athletePoses";
import { applyBoutEvent, startBoutView, STRIKES } from "./boutChoreography";
import { boutFrame } from "./boutFrame";
import { crossing } from "./boutGeometry";

const stage = { left: 270, right: 370 };
const pair: PairProfiles = [athleteProfile(["form-4-double"], "a"), athleteProfile(["form-5-staff"], "b")];

describe("Fotogrammi dei tornei", () => {
  it("dà la precedenza alla tecnica annunciata e rientra in guardia senza spostare il tocco", () => {
    const profiles: PairProfiles = [athleteProfile(["form-1", "form-2", "form-3-long", "form-4-long"], "a"), NOVICE];
    const cut = applyBoutEvent(startBoutView(), {
      t: 0, type: "move", steps: [0, 4], ms: 560,
      action: { attacker: "a", kind: "finish", x: 369, y: 121, from: -150, motionForm: 1 },
    });
    const hit = applyBoutEvent(cut, { t: 560, type: "hit", side: "b" });
    const rest = applyBoutEvent(hit, { t: 1660, type: "move", steps: [0, 0], ms: 500 });
    const end = boutFrame(stage, profiles, hit, .7);
    expect(end.profiles[0].form).toBe(1);
    expect(end.tips.a!.x + end.steps[0]).toBeCloseTo(369);
    expect(end.tips.a!.y).toBeCloseTo(121);
    const back = boutFrame(stage, profiles, rest, 0);
    expect(back.tips.a).toEqual(end.tips.a);
    expect(back.hands!.a).toEqual(end.hands!.a);
    expect(boutFrame(stage, profiles, rest, 1).profiles[0].form).toBe(4);
  });

  it("mantiene la lunghezza durante l'ingresso e blocca anche un fotogramma tardivo sull'incrocio", () => {
    const move = applyBoutEvent(startBoutView(), {
      t: 0, type: "move", steps: [9, 3], ms: 240, action: { attacker: "a", kind: "cross", height: 101 },
    });
    const exact = crossing(stage, pair, move.steps, 101);
    for (const p of [0, .25, .5, .75, .99]) {
      const frame = boutFrame(stage, pair, move, p);
      expect(frame.contact).toBeUndefined();
      expect(frame.steps[0]).toBeLessThan(exact.steps[0]);
      for (const [i, side] of (["a", "b"] as const).entries()) {
        const [x, y] = frame.hands![side]!;
        const tip = frame.tips[side]!;
        expect(Math.hypot(tip.x - x, tip.y - y)).toBeCloseTo(LIGHT_LENGTH[specialty(pair[i].branch)!]);
      }
    }
    const contact = applyBoutEvent(move, { t: 240, type: "effect", effect: { kind: "clash" } });
    expect(boutFrame(stage, pair, contact, .65)).toMatchObject(exact);
    const rest = applyBoutEvent(contact, { t: 336, type: "move", recovery: 1, ms: 230, steps: [0, 0] });
    const first = boutFrame(stage, pair, rest, 0);
    expect(first.steps).toEqual(exact.steps);
    expect(first.tips.a!.x).toBeCloseTo(exact.tips.a.x);
    expect(boutFrame(stage, pair, rest, 1).tips).toEqual({});
  });

  it("finta e ritorno muovono la luce senza inventare un contatto", () => {
    const move = applyBoutEvent(startBoutView(), {
      t: 0, type: "move", steps: [5, 2], ms: 220, action: { attacker: "a", kind: "feint" },
    });
    const first = boutFrame(stage, pair, move, 0);
    const last = boutFrame(stage, pair, move, 1);
    expect(last.tips.a!.x).toBeGreaterThan(first.tips.a!.x);
    expect(last.tips.b).toBeUndefined();
    expect(last.contact).toBeUndefined();
    const back = applyBoutEvent(move, { t: 220, type: "move", steps: [0, 0], ms: 250 });
    expect(boutFrame(stage, pair, back, 0).tips.a).toEqual(last.tips.a);
  });

  it("chiude il colpo esattamente sul bersaglio e riparte da lì dopo l'OH", () => {
    for (const strike of STRIKES) for (const side of ["a", "b"] as const) {
      const index = side === "a" ? 0 : 1;
      const x = index ? stage.left + 1 : stage.right - 1;
      const move = applyBoutEvent(startBoutView(), {
        t: 0, type: "move", steps: [0, 0], ms: 340,
        action: { attacker: side, kind: "finish", x, y: strike.y, from: strike.from },
      });
      const hit = applyBoutEvent(move, { t: 340, type: "hit", side: index ? "a" : "b" });
      const rest = applyBoutEvent(hit, { t: 1440, type: "move", steps: [0, 0], ms: 500 });
      for (const profiles of [pair, [NOVICE, NOVICE] as PairProfiles]) {
        for (const frame of [boutFrame(stage, profiles, hit, .7), boutFrame(stage, profiles, rest, 0)]) {
          expect(frame.tips[side]!.x + frame.steps[index]).toBeCloseTo(x);
          expect(frame.tips[side]!.y).toBeCloseTo(strike.y);
        }
      }
    }
  });

  it("ancora il piede di appoggio su avanzamento e ritirata", () => {
    for (const d of [-14, 14]) {
      const lead = Math.sign(d);
      const start = POSES.fencingStep(d, .25);
      expect(start(-lead)).toEqual({ shift: -d * .25, lift: 0 });
      expect(start(lead).lift).toBeGreaterThan(0);
      const end = POSES.fencingStep(d, .75);
      expect(end(lead).shift).toBeCloseTo(d * .25);
      expect(end(-lead).lift).toBeGreaterThan(0);
    }
  });
});
