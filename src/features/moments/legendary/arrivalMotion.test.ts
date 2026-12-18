import { describe, expect, it } from "vitest";
import { LUDODEX_LEGENDARIES } from "../../../content/ludowiki";
import { LEGENDARY_LOOKS } from "../../../content/athleteLooks";
import { LIGHT_LENGTH, LONG_HAND_OFFSET } from "../../people/athleteEquipment";
import { FORM_MOTION } from "../../people/athleteMotion";
import type { Point } from "../../people/athleteShape";
import { MOMENT_DURATION_MS } from "../momentContent";
import { arrivalPose, arrivalProfile } from "./arrivalMotion";

const distance = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1]);

describe("Il Saluto", () => {
  it("ricava dal Ludodex la divisa del rituale per ogni identità", () => {
    for (const person of LUDODEX_LEGENDARIES) {
      expect(arrivalProfile(person)).toMatchObject({
        ...LEGENDARY_LOOKS[person.id],
        uniform: person.kind === "secret" ? "#ef4545" : "#ffda37", branch: "Spada Lunga",
      });
    }
  });

  it("mantiene gomito e polso, anche sulla seconda presa, dal passo alla guardia", () => {
    const forms = new Set(LUDODEX_LEGENDARIES.map(person => arrivalProfile(person).form));
    for (const form of forms) {
      for (let ms = 0; ms <= MOMENT_DURATION_MS; ms += 50) {
        const { arms, hand, tip, joined } = arrivalPose(ms / 1000, form);
        const [shoulder, elbow, wrist] = arms[0];
        expect(wrist).toEqual(hand);
        expect(distance(shoulder, elbow)).toBeCloseTo(FORM_MOTION[form].arm);
        expect(distance(elbow, hand)).toBeCloseTo(FORM_MOTION[form].arm);
        expect(distance(hand, tip)).toBeCloseTo(LIGHT_LENGTH.long);
        if (!joined) continue;
        const [back, joint, other] = arms[1];
        expect(distance(other!, hand)).toBeCloseTo(LONG_HAND_OFFSET);
        expect(distance(other!, tip)).toBeCloseTo(LIGHT_LENGTH.long + LONG_HAND_OFFSET);
        expect(distance(back, joint)).toBeCloseTo(form === 3 ? 10.3 : 11);
      }
    }
  });
});
