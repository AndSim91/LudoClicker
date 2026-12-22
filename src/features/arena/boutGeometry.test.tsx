import { render } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { athleteProfile, NOVICE, specialty, type PairProfiles } from "../people/athleteMotion";
import { POSES } from "../people/athletePoses";
import { HILT_FRONT, LIGHT_LENGTH } from "../people/athleteEquipment";
import { BoutPair } from "./BoutPair";
import {
  addExchange, applyBoutEvent, CONTACT_MS, decisive, disarm, DISARM_MS, LATERAL_CUT,
  planWeaponMoves, startBoutView, STRIKES, type AddBoutEvent, type BoutEvent,
} from "./boutChoreography";
import { boutFrame } from "./boutFrame";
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
  it("riusa le prese fra i fotogrammi e le aggiorna al cambio di campo, coppia o azione", () => {
    const move = applyBoutEvent(startBoutView(), {
      t: 0, type: "move", steps: [9, 3], ms: 240, action: { attacker: "a", kind: "cross", height: 101 },
    });
    const draw = (progress: number, stage = gym, pair = profiles, view = move) => (
      <svg><BoutPair stage={stage} profiles={pair} view={view} progress={progress} sabers={{ a: "red", b: "blue" }} /></svg>
    );
    const sweep = vi.spyOn(POSES, "bladeSweep");
    try {
      const { container, rerender } = render(draw(.25));
      const first = container.innerHTML;
      expect(sweep).toHaveBeenCalledTimes(2);
      rerender(draw(.7));
      expect(container.innerHTML).not.toEqual(first);
      rerender(draw(.25));
      expect(container.innerHTML).toEqual(first);
      expect(sweep).toHaveBeenCalledTimes(2);
      rerender(draw(.25, final));
      expect(sweep).toHaveBeenCalledTimes(4);
      const pair: PairProfiles = [NOVICE, NOVICE];
      rerender(draw(.25, final, pair));
      expect(sweep).toHaveBeenCalledTimes(6);
      const back = applyBoutEvent(move, { type: "move", t: 240, steps: [0, 0], ms: 280 });
      rerender(draw(.25, final, pair, back));
      expect(sweep).toHaveBeenCalledTimes(8);
    } finally {
      sweep.mockRestore();
    }
  });

  it("estrae attacco e parata separatamente e conserva entrambe le Forme fino al recupero", () => {
    const pair: PairProfiles = [
      athleteProfile(["form-1", "form-2", "form-3-long", "form-4-long"], "a"),
      athleteProfile(["form-1", "form-2", "form-3-double", "form-4-double", "form-7"], "b"),
    ];
    let view = startBoutView();
    const draw = () => <svg><BoutPair stage={gym} profiles={pair} view={view} sabers={{ a: "red", b: "blue" }} /></svg>;
    const { container, rerender } = render(draw());
    const move = { type: "move", t: 0, ms: 240, steps: [0, 0] as [number, number] } as const;
    for (const [attacker, attackRoll, parryRoll, expected] of [
      ["a", .44, .6, [4, 3]],
      ["a", .12, .59, [4, 4]],
      ["a", .45, .99, [3, 3]],
      ["b", .6, .75, [2, 3]],
      ["b", 0, .9, [1, 4]],
    ] as const) {
      const event: BoutEvent = { ...move, action: { attacker, kind: "cross", height: 101 } };
      const rolls = [.5, attackRoll, parryRoll];
      planWeaponMoves([event], () => rolls.shift()!);
      expect(rolls).toHaveLength(0);
      view = applyBoutEvent(view, event);
      const { profiles, contact, tips } = boutLayout(gym, pair, view);
      expect(profiles.map(profile => profile.form)).toEqual(expected);
      for (const p of [0, .5, 1]) expect(boutFrame(gym, pair, view, p).profiles).toEqual(profiles);
      view = applyBoutEvent(view, { type: "effect", t: 240, effect: { kind: "clash" } });
      rerender(draw());
      const figures = container.querySelectorAll(".gym-fighter");
      profiles.forEach((profile, i) => expect(figures[i]).toHaveAttribute("data-form", String(profile.form)));
      expect(figures[0].querySelectorAll(".is-long")).toHaveLength(1);
      expect(figures[1].querySelectorAll(".is-dual")).toHaveLength(2);
      expect(contact).toEqual(crossing(gym, profiles, [0, 0], 101).contact);
      view = applyBoutEvent(view, { ...move, recovery: 1 });
      const back = boutFrame(gym, pair, view, 0);
      expect(back.profiles).toEqual(profiles);
      for (const side of ["a", "b"] as const) {
        expect(back.tips[side]!.x).toBeCloseTo(tips[side]!.x);
        expect(back.tips[side]!.y).toBeCloseTo(tips[side]!.y);
      }
    }
    expect(pair.map(p => p.form)).toEqual([4, 4]);
  });

  it("prepara entrambe le lame in guardia e le riallinea sulla scintilla della dimostrazione", () => {
    const pair: PairProfiles = [athleteProfile(["form-3-long"], "a"), athleteProfile(["form-5-long"], "b")];
    const stage = { left: -5, right: 81 };
    for (const attacker of ["a", "b"] as const) {
      let view = applyBoutEvent(startBoutView(), {
        type: "move", t: 0, ms: 680, action: { kind: "cross", attacker, height: 96 }, steps: [0, 0],
      });
      for (const side of ["a", "b"] as const) {
        view = applyBoutEvent(view, { type: "pose", t: 0, side, pose: { pose: "attack", angle: -67 } });
      }
      const guard = boutLayout(stage, pair, view);
      const contact = crossing(stage, pair, [0, 0], 96);
      expect(guard.tips.a!.y).toBeLessThan(contact.tips.a.y);
      expect(guard.tips.b!.y).toBeLessThan(contact.tips.b.y);
      const hit = applyBoutEvent(view, { type: "effect", t: 680, effect: { kind: "clash" } });
      expect(boutLayout(stage, pair, hit).tips).toEqual(contact.tips);
    }
  });

  it("estrae la variante a una mano solo per il 20% degli attacchi, mai per il difensore", () => {
    const { add, events } = plan();
    const pair: PairProfiles = [profiles[1], profiles[1]];
    let t = 0;
    for (const attacker of [0, 1, 0, 1, 0] as const) {
      t = addExchange(add, t, { attacker, reach: 7, attackMs: 200, recoverMs: 400, clash: true }, 1, [0, 0]);
    }
    const rolls = [.199, .2, .4, .6, .8].flatMap(grip => [grip, .1, .1]);
    planWeaponMoves(events, () => rolls.shift()!);
    expect(rolls).toHaveLength(0);
    let view = startBoutView();
    const draw = () => <svg><BoutPair stage={gym} profiles={pair} view={view} sabers={{ a: "red", b: "blue" }} /></svg>;
    const { container, rerender } = render(draw());
    for (const event of events) {
      view = applyBoutEvent(view, event);
      rerender(draw());
      const single = event.t < 160 + CONTACT_MS;
      const [a, b] = container.querySelectorAll(".gym-step");
      expect(a.querySelectorAll(".is-staff .athlete-hand")).toHaveLength(single ? 0 : 2);
      expect(a.querySelectorAll(".athlete-free-arm")).toHaveLength(single ? 1 : 0);
      expect(b.querySelectorAll(".is-staff .athlete-hand")).toHaveLength(2);
    }
  });

  it("mantiene la presa scelta durante tutti i fotogrammi del punto e la rilascia al recupero", () => {
    const { add, events } = plan();
    decisive(add, final, 0, 340, { winner: "b", strike: STRIKES[2] });
    let draws = 0;
    planWeaponMoves(events, () => { draws++; return .1; });
    let view = startBoutView();
    for (const event of events) {
      view = applyBoutEvent(view, event);
      if (event.type === "pose" && event.pose.sweep !== undefined) expect(view.action?.singleStaff).toBe(true);
    }
    expect(draws).toBe(2); // Presa e attacco, nessuna parata sul punto.
    expect(view.action).toBeUndefined();
  });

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
            const [x, y] = pose.staffCenter ?? pose.arms[0][2]!;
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
    planWeaponMoves(events, () => .5);
    let view = startBoutView();
    const draw = () => <svg><BoutPair stage={gym} profiles={[profiles[0], profiles[0]]} view={view} sabers={{ a: "blue", b: "gold" }} /></svg>;
    const { container, rerender } = render(draw());
    const hands = () => Array.from(container.querySelectorAll(".dual-arm[data-active=true]"), (el) => el.getAttribute("data-hand"));
    const seen = [];
    let prepared = hands();
    expect(container.querySelectorAll('[data-guard="dual"]')).toHaveLength(2);
    for (const event of events) {
      const previous = view.attacks;
      view = applyBoutEvent(view, event);
      if (event.type === "move" && event.recovery) {
        expect(view.attacks).toEqual(previous);
        rerender(draw());
        prepared = hands();
      }
      if (event.type === "move" && event.action) {
        rerender(draw());
        expect(hands()).toEqual(prepared);
        expect(container.querySelector("[data-guard]")).toBeNull();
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

  it("dopo il disarmo esegue un laterale a due mani e tocca il fianco con il tratto finale della lama", () => {
    const { add, events } = plan();
    disarm(add, gym, 0, { winner: "a", strike: LATERAL_CUT });
    const pair: PairProfiles = [NOVICE, NOVICE];
    const cut = events.findIndex(e => e.type === "move" && e.action?.kind === "finish");
    const start = events.slice(0, cut + 1).reduce(applyBoutEvent, startBoutView());
    const loaded = boutFrame(gym, pair, start, .44);
    const [hx, hy] = loaded.hands!.a!;
    const tip = loaded.tips.a!;
    expect(tip.x).toBeLessThan(hx);
    const { container } = render(<svg><BoutPair stage={gym} profiles={pair} view={start} progress={.44}
      sabers={{ a: "blue", b: "blue" }} /></svg>);
    expect(container.querySelectorAll('[data-joined="true"] .athlete-hand')).toHaveLength(2);
    const projected = Math.hypot(tip.x - hx, tip.y - hy);
    expect(container.querySelector(".sport-glow path")).toHaveAttribute("d", `M0 -${HILT_FRONT.long}V${-projected}`);

    const hit = events.filter(e => e.t <= DISARM_MS).reduce(applyBoutEvent, startBoutView());
    const contact = hit.effects.find(e => e.kind === "touch");
    if (contact?.kind !== "touch") throw Error("Punto mancante");
    const { steps, tips, hands } = boutFrame(gym, pair, hit, .9);
    const [x, y] = hands!.a!;
    const along = (contact.x - steps[0] - x) / (tips.a!.x - x);
    expect(along).toBeGreaterThan(.75);
    expect(along).toBeLessThan(1);
    expect(y + along * (tips.a!.y - y)).toBeCloseTo(contact.y);
    expect(contact.y).toBe(121);
  });

  it("fa iniziare il disarmo dalla posizione effettiva del polso", () => {
    const { add, events } = plan();
    const pair: PairProfiles = [
      athleteProfile(["form-3-double", "form-4-double"], "a"),
      athleteProfile(["form-3-staff", "form-4-staff", "form-5-staff"], "b"),
    ];
    disarm(add, final, 0, { winner: "a", strike: STRIKES[0] });
    const rolls = [.5, .99, .99, .5, 0];
    planWeaponMoves(events, () => rolls.shift()!);
    const initial = startBoutView();
    const view = events.filter((event) => event.t <= 480).reduce(applyBoutEvent, initial);
    const drop = dropLayout(final, pair, view.dropped!);
    const { steps, tips, profiles: bound } = boutLayout(final, pair, view);
    expect(bound.map(profile => profile.form)).toEqual([3, 3]);
    expect(view.effects.some((e) => e.kind === "clash")).toBe(false);
    expect(drop.x + drop.bx).toBeCloseTo(tips.b!.x + steps[1]);
    expect(drop.y + drop.by).toBeCloseTo(tips.b!.y);
    const cut = events.filter(event => event.t <= DISARM_MS).reduce(applyBoutEvent, initial);
    expect(boutLayout(final, pair, cut).profiles[0].form).toBe(4);
    expect(dropLayout(final, pair, cut.dropped!)).toEqual(drop);
    const start = events.slice(0, events.findIndex(e => e.type === "move" && e.action?.kind === "finish") + 1)
      .reduce(applyBoutEvent, initial);
    const frame = boutFrame(final, pair, start, 0);
    expect(frame.tips.a!.x).toBeCloseTo(tips.a!.x);
    expect(frame.tips.a!.y).toBeCloseTo(tips.a!.y);
  });
});
