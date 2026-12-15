import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { athleteProfile, NOVICE, specialty, type PairProfiles } from "../people/athleteMotion";
import { POSES } from "../people/athletePoses";
import { LIGHT_LENGTH } from "../people/athleteEquipment";
import { BoutPair } from "./BoutPair";
import { addExchange, applyBoutEvent, CONTACT_MS, decisive, disarm, startBoutView, STRIKES, type AddBoutEvent, type BoutEvent } from "./boutChoreography";
import { boutLayout, crossing, dropLayout } from "./boutGeometry";

const gym = { left: 290, right: 352 };
const final = { left: 270, right: 370 };
const kinds = ["long", "double", "staff"] as const;
const profiles: PairProfiles = [athleteProfile(["form-4-double"], "a"), athleteProfile(["form-5-staff"], "b")];

function plan() {
  const events: BoutEvent[] = [];
  const add: AddBoutEvent = (t, event) => events.push({ t, ...event });
  return { events, add };
}

describe("Geometria dei duelli", () => {
  for (const left of kinds) for (const right of kinds) {
    it(`porta la scintilla sui due tratti visibili per ${left} e ${right}`, () => {
      for (const stage of [gym, final]) for (const form of [3, 4, 5] as const) {
        const pair: PairProfiles = [athleteProfile([`form-${form}-${left}`], "a"), athleteProfile([`form-5-${right}`], "b")];
        for (const y of [99, 104]) {
          const { tips, contact, steps } = crossing(stage, pair, form === 4 ? [12, 5] : [-4, -10], y);
          pair.forEach(({ form, branch }, i) => {
            const special = specialty(branch);
            const tip = i ? tips.b : tips.a;
            const pose = POSES.stance(i ? stage.right : stage.left, i ? -1 : 1, "attack", { form, special, tip });
            const [x, y] = pose.arms[0][2]!;
            const t = (contact.y - y) / (tip.y - y);
            const length = Math.hypot(tip.x - x, tip.y - y);
            expect(length).toBeCloseTo(LIGHT_LENGTH[special ?? "long"]);
            expect(t * length).toBeGreaterThan(special === "staff" ? 8 : 4.5);
            expect(t).toBeLessThan(1);
            expect(x + steps[i] + t * (tip.x - x)).toBeCloseTo(contact.x);
          });
        }
      }
    });
  }

  it("blocca il contatto prima del recupero e scambia le estremità del bastone solo dopo", () => {
    const { add, events } = plan();
    const exchange = { attacker: 0 as const, reach: 10, attackMs: 200, recoverMs: 400, clash: true };
    expect(addExchange(add, 0, exchange, 1, [1, 0])).toBe(600);
    const [attack, flash, recover] = events;
    const atContact = [attack, flash].reduce(applyBoutEvent, startBoutView());
    expect(recover.t - flash.t).toBe(CONTACT_MS);
    expect(atContact.effects[0].kind).toBe("clash");
    expect(atContact.turns).toBe(0);
    const back = applyBoutEvent(atContact, recover);
    expect(back.effects).toHaveLength(0);
    expect(back.turns).toBe(1);
    expect(POSES.recovery(back.recovery!, back.moveMs)).toBe("jump");
    expect(applyBoutEvent({ ...back, hit: "b" }, attack).hit).toBeUndefined();
  });

  it("alterna ogni atleta sulle proprie azioni e mantiene la stessa mano per tutti i fotogrammi", () => {
    const { add, events } = plan();
    let t = 0;
    for (const attacker of [0, 1, 0, 0, 1] as const) {
      t = addExchange(add, t, { attacker, reach: 8, attackMs: 240, recoverMs: 350, clash: true }, 1, [0, 0]);
    }
    decisive(add, gym, t, 340, { winner: "a", strike: STRIKES[0] });
    let view = startBoutView();
    const draw = () => <svg><BoutPair stage={gym} profiles={[profiles[0], profiles[0]]} view={view} sabers={{ a: "blue", b: "gold" }} /></svg>;
    const { container, rerender } = render(draw());
    const hands = () => Array.from(container.querySelectorAll(".dual-arm[data-active=true]"), (el) => el.getAttribute("data-hand"));
    const seen = [];
    for (const event of events) {
      view = applyBoutEvent(view, event);
      if (event.type === "move" && event.action) {
        rerender(draw());
        seen.push(hands());
      }
      if (event.type === "pose" && event.pose.sweep !== undefined) {
        rerender(draw());
        expect(hands()).toEqual(["far", "far"]);
      }
    }
    expect(seen).toEqual([["near", "near"], ["near", "near"], ["far", "near"], ["near", "near"], ["near", "far"], ["far", "far"]]);
  });

  it("mantiene la punta sulla luce del punto per ogni altezza e da entrambi i lati", () => {
    for (const profile of [NOVICE, ...profiles]) for (const winner of ["a", "b"] as const) for (const strike of STRIKES) {
      const { add, events } = plan();
      decisive(add, final, 0, 340, { winner, strike });
      const view = events.filter((event) => event.t <= 340).reduce(applyBoutEvent, startBoutView());
      const { steps, tips } = boutLayout(final, [profile, profile], view);
      const touch = view.effects.find((e) => e.kind === "touch");
      if (touch?.kind !== "touch") throw Error("Punto mancante");
      expect(tips[winner]!.x + steps[winner === "a" ? 0 : 1]).toBeCloseTo(touch.x);
      expect(tips[winner]!.y).toBeCloseTo(touch.y);
    }
  });

  it("fa iniziare il disarmo dalla posizione effettiva del polso", () => {
    const { add, events } = plan();
    disarm(add, final, 0, { winner: "a", strike: STRIKES[0] });
    const view = events.filter((event) => event.t <= 480).reduce(applyBoutEvent, startBoutView());
    const drop = dropLayout(final, profiles, view.dropped!);
    const { steps, tips } = boutLayout(final, profiles, view);
    expect(view.effects.some((e) => e.kind === "clash")).toBe(false);
    expect(drop.x + drop.bx).toBeCloseTo(tips.b!.x + steps[1]);
    expect(drop.y + drop.by).toBeCloseTo(tips.b!.y);
  });
});
