import { expect, it } from "vitest";
import { getChallengers } from "../../game/cthulhu";
import { completeChallenge, createChallengeGame } from "../../game/testing/finale";
import { LIGHT_LENGTH, trainingBlade } from "../people/athleteEquipment";
import { FORM_MOTION } from "../people/athleteMotion";
import { ATHLETE_HEAD_R } from "../people/athleteShape";
import { CIRCLE_RADIUS, CONTACT, FLOOR_SCALE, MEET_Y, saluteFormation, saluteStep } from "./saluteFormation";

it("veste i sei vincitori in ordine di squadra e mantiene blu le lame prima del Corso Y", () => {
  const state = createChallengeGame(34_000, 34_000);
  const ids = getChallengers(state).slice(0, 6).map(person => person.id);
  const second = state.contacts.find(person => person.id === ids[1])!;
  second.forms = ["form-1", "course-x", "form-2"];
  const third = state.contacts.find(person => person.id === ids[2])!;
  third.forms = [...second.forms, "course-y", "form-4-long"];
  const result = completeChallenge(state, ids, 1_000);
  expect(result.finale?.cthulhu?.last.won).toBe(true);
  const team = saluteFormation(result);
  expect(team[0].profile.uniform).toBe("novice");
  expect(team[1].profile.uniform).toBe("initiate");
  expect(team[0].color).toBe(team[1].color);
  expect(team[2].profile.form).toBe(4);
  expect(team[2].color).toBe(trainingBlade(team[2].profile.uniform, third.rarity, third.id));
});

it("dispone tutti sul cerchio attorno allo stemma, su entrambi i lati e a tre profondità", () => {
  const team = saluteFormation({ contacts: [], collaborators: [] });
  const angles = team.map(member => {
    const { x, y } = saluteStep(member, CONTACT);
    expect(Math.hypot(x, y / FLOOR_SCALE)).toBeCloseTo(CIRCLE_RADIUS);
    return Math.atan2(y / FLOOR_SCALE, x * member.side) * 180 / Math.PI;
  }).sort((a, b) => a - b);
  angles.forEach((angle, i) => {
    const next = angles[i + 1] ?? angles[0] + 360;
    expect(next - angle).toBeGreaterThan(40);
    expect(next - angle).toBeLessThan(80);
  });
});

it("alterna sei appoggi regolari senza soste e accende la lama dopo il primo passo", () => {
  for (const member of saluteFormation({ contacts: [], collaborators: [] })) {
    let prev = saluteStep(member, 0);
    const landings: { side: number; frame: number }[] = [];
    for (let frame = 1; frame <= 310; frame++) {
      const step = saluteStep(member, frame / 100);
      for (const side of [-1, 1]) {
        if (prev.feet(side).lift > 0 && step.feet(side).lift === 0) {
          const soleX = (leg: number) => leg * (step.pose.stance! + .6) + step.feet(leg).shift;
          expect(soleX(side)).toBeGreaterThan(soleX(-side));
          landings.push({ side, frame });
        }
      }
      if (!landings.length) expect(step.lit).toBe(0);
      else if (frame > landings[0].frame) expect(step.lit).toBeGreaterThan(0);
      if (frame >= 25 && frame <= 290) expect(step.x).toBeGreaterThan(prev.x);
      prev = step;
    }
    expect(landings.map(step => step.side)).toEqual([-1, 1, -1, 1, -1, 1]);
    const intervals = landings.slice(1).map(({ frame }, i) => frame - landings[i].frame);
    expect(Math.max(...intervals) - Math.min(...intervals)).toBeLessThanOrEqual(1);
    expect(prev.lit).toBe(1);
  }
});

it("incrocia le sei spade sopra le teste solo dal lampo in poi, con la presa sull’elsa", () => {
  const team = saluteFormation({ contacts: [], collaborators: [] });
  for (const member of team) {
    for (const form of [1, 2, 3, 4, 5, 6, 7] as const) {
      const athlete = { ...member, profile: { ...member.profile, form } };
      for (const time of [.4, .77, 1.8, 2.45, 2.8, 3.1, CONTACT - .05, CONTACT, CONTACT + .1, 4]) {
        const { hand, pose, angle, bend, x, y, size, lit } = saluteStep(athlete, time);
        const [shoulder, elbow, wrist] = pose.arms[0];
        expect(wrist).toEqual(hand);
        for (const [px, py] of [shoulder, hand]) {
          expect(Math.hypot(px - elbow[0], py - elbow[1])).toBeCloseTo(FORM_MOTION[form].arm);
        }
        if (time < 1) expect(angle + bend).toBeGreaterThan(90);
        else {
          expect(angle + bend).toBeGreaterThan(0);
          expect(angle + bend).toBeLessThan(90);
        }
        if (time === .77) expect(lit).toBe(1);
        if (!lit) continue;
        const b = bend * Math.PI / 180;
        const dx = -x / size;
        const dy = (MEET_Y - y) / size + 23;
        const wx = dx * Math.cos(b) + dy * Math.sin(b) - hand[0];
        const wy = dy * Math.cos(b) - dx * Math.sin(b) + 127 - hand[1];
        if (time < CONTACT) {
          // In guardia alta la punta può già superare l'altezza del lampo,
          // ma resta dalla parte dell'atleta fino all'incrocio.
          const gripX = hand[0] * Math.cos(b) - (hand[1] - 127) * Math.sin(b);
          const tipX = gripX + LIGHT_LENGTH.long * Math.sin((angle + bend) * Math.PI / 180);
          expect(tipX).toBeLessThan(dx);
        } else {
          const distance = Math.hypot(wx, wy);
          const headTop = y + size * (pose.head[1] - ATHLETE_HEAD_R - 150);
          expect(MEET_Y).toBeLessThan(headTop);
          expect(angle).toBeCloseTo(Math.atan2(wx, -wy) * 180 / Math.PI);
          if (time === CONTACT) expect(distance).toBeCloseTo(LIGHT_LENGTH.long);
          else expect(distance).toBeLessThan(LIGHT_LENGTH.long);
        }
      }
    }
  }
});

it("mantiene fermo sul parquet almeno un piede in ogni passo, anche in diagonale", () => {
  for (const member of saluteFormation({ contacts: [], collaborators: [] }).slice(0, 3)) {
    const soles = (time: number) => {
      const { x, y, feet, size, pose } = saluteStep(member, time);
      return [-1, 1].map(side => {
        const { shift, depth, lift } = feet(side);
        return { x: x + size * (side * (pose.stance! + .6) + shift), y: y + size * depth, lift };
      });
    };
    let prev = soles(0);
    for (let frame = 1; frame <= 210; frame++) {
      const curr = soles(frame / 60);
      expect(curr.some((p, i) => p.lift < .001 && Math.hypot(p.x - prev[i].x, p.y - prev[i].y) < .001)).toBe(true);
      prev = curr;
    }
  }
});
