import { getCollaboratorsByContactId, getContactsById } from "../../game/runtimeIndexes";
import type { GameState } from "../../game/types";
import { trainingBlade } from "../people/athleteEquipment";
import { athleteProfile } from "../people/athleteMotion";
import { POSES } from "../people/athletePoses";
import { ease, phase, pulse } from "../people/sceneMotion";
import { TEAM_COLORS } from "../tournaments/cthulhuPresentation";

export const SALUTE_MS = 4_000;
export const CONTACT = 3.32;
export const MEET_Y = -80;
export const CIRCLE_RADIUS = 52;
export const FLOOR_SCALE = .435;

// Tre coppie speculari sullo stesso cerchio. Gli angoli sul parquet
// separano le sagome in prospettiva e lasciano visibili le prese.
const rows = [
  { azimuth: -54, size: .905, aim: 30, guard: 28.5, startX: 69, startY: -47, raise: .72 },
  { azimuth: 0, size: 1.155, aim: 48, guard: 35, startX: 99, startY: 0, raise: .75 },
  { azimuth: 66, size: 1.15, aim: 8, guard: 3, startX: 88, startY: 57, raise: .8 },
];

export function saluteFormation(state: Pick<GameState, "contacts" | "collaborators" | "finale">) {
  const last = state.finale?.cthulhu?.last;
  return TEAM_COLORS.map((_, i) => {
    const row = Math.min(i, TEAM_COLORS.length - 1 - i);
    const side = i < 3 ? 1 : -1;
    const id = last?.won && last.teamIds?.[i];
    const contact = id && getContactsById(state.contacts).get(id);
    // Le repliche senza identificativi non permettono di distinguere gli omonimi.
    if (!contact) {
      const key = `saluto-${i}`;
      const profile = athleteProfile(["form-4-long"], key);
      return { row, side, profile, color: trainingBlade(profile.uniform, "common", key) };
    }
    const student = getCollaboratorsByContactId(state.collaborators).get(contact.id) ?? contact;
    const rarity = contact.secretLegendaryId ? "secret-legendary" : contact.rarity;
    const profile = athleteProfile(student.forms, contact.id, student.training?.formId, student.formBranchPreferences, rarity);
    return { row, side, profile, color: trainingBlade(profile.uniform, rarity, contact.id) };
  });
}

export type SaluteMember = ReturnType<typeof saluteFormation>[number];

export function saluteStep({ row, side, profile }: SaluteMember, time: number) {
  const { azimuth, size, aim, guard, startX, startY, raise } = rows[row];
  const rad = azimuth * Math.PI / 180;
  const dx = Math.cos(rad) / size;
  const dy = Math.sin(rad) * FLOOR_SCALE / size;
  const x = -CIRCLE_RADIUS * dx;
  const y = CIRCLE_RADIUS * dy;

  const delay = (2 - row) * .045 + (side < 0 ? .035 : 0);
  const local = time - delay;
  const step = POSES.walkAcross(phase(.04, 2.95, local), startX / size + x, y - startY / size);
  const lit = ease(0, .26, step.sinceFirstLanding);
  const gather = ease(raise, raise + .78, local);
  const bow = pulse(1.81, 2.1, 2.12, 2.54, local);
  const bend = 1.5 * step.load * (1 - gather) + 5 * bow;
  const present = phase(2.40 + delay, CONTACT, time) ** 1.65;
  const crossing = 5 * (1 - (1 - phase(CONTACT, CONTACT + .35, time)) ** 2);
  const blade = POSES.salute(profile.form, {
    target: [-x, MEET_Y / size - y], aim, gather, present, crossing, bow,
    // La coppia di fondo alza la presa per lasciare libero l'arco delle lame laterali.
    guardHeight: row === 0 ? 1 - ease(1.46, 2.52, local) : row === 1 ? -1 : 0,
    carryAngle: 126 + (guard - 126) * gather - bend,
    swing: step.swing * (1 - .7 * gather), stance: step.stance,
  });
  return {
    ...blade, size, feet: step.feet, bend,
    x: (x + step.x) * size,
    y: (y + step.y) * size,
    lit, opacity: ease(0, .24, local),
  };
}
