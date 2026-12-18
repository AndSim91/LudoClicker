import type { GameState, TournamentParticipant } from "../../../game/types";
import { getContactsById } from "../../../game/runtimeIndexes";
import { memberProfile } from "../../people/memberProfile";
import { HILT_FRONT, trainingBlade } from "../../people/athleteEquipment";
import { athleteProfile } from "../../people/athleteMotion";
import { POSES } from "../../people/athletePoses";
import { ease, phase } from "../../people/sceneMotion";
import { formsOf } from "../../tournaments/finalDuel";

export function chroniclesChampion(person?: TournamentParticipant, state?: GameState) {
  const id = person?.ownedContactId ?? person?.id ?? "elena-serra-19";
  const rarity = person?.secretLegendaryId ? "secret-legendary" : person?.rarity ?? "rare";
  const forms = person ? formsOf(person) : ["form-4-long"] as const;
  const contact = person?.ownedContactId && state && getContactsById(state.contacts).get(person.ownedContactId);
  if (contact) {
    const profile = memberProfile(contact, { forms, formBranchPreferences: person?.weapon && [person.weapon] },
      "presentation", state?.appearancePurchases);
    return { ...profile, color: profile.saber };
  }
  const profile = athleteProfile(forms, id, undefined, person?.weapon && [person.weapon], rarity);
  return { ...profile, color: trainingBlade(profile.uniform, rarity, id) };
}

export type ChroniclesChampion = ReturnType<typeof chroniclesChampion>;
export const sample = [chroniclesChampion()];
const profile = athleteProfile(["form-4-long"], "legend", undefined, undefined, "secret-legendary");
export const legend = { ...profile, color: trainingBlade(profile.uniform, "secret-legendary", "legend") };

export const wave = (a: number, b: number, t: number) => Math.sin(Math.PI * phase(a, b, t));

export function bowAt(t: number) {
  const pose = POSES.bowWithBlade(legend.form, ease(.24, 1.05, t), ease(.31, 1.12, t));
  return { ...pose, bend: pose.bend + 3 * wave(.46, 1.47, t) };
}

// La scintilla si stacca dall'emettitore quando la lama si spegne.
const release = .46;
const { hand, angle, bend } = bowAt(release);
const rad = Math.PI / 180;
const dx = hand[0] + HILT_FRONT.long * Math.sin(angle * rad);
const dy = hand[1] - HILT_FRONT.long * Math.cos(angle * rad) - 127;
const emitterX = dx * Math.cos(bend * rad) - dy * Math.sin(bend * rad);
const emitterY = dx * Math.sin(bend * rad) + dy * Math.cos(bend * rad) + 127 - 150;

export function honorGuard(pair: boolean) {
  return [-1, 1].flatMap(side => [0, 1, 2].map(row => {
    const size = [2.5, 2.99, 3.52][row];
    const x = 640 + side * (pair ? [273, 394, 536] : [228, 369, 532])[row];
    const y = [407, 437, 481][row];
    const start = 1.27 + row * .29 + (side > 0 ? .09 : 0);
    const theta = (row - 1) * Math.PI / 3;
    return {
      x, y, size, side, row, start,
      launch: start + release, land: 3.54 + .23 * row + (side > 0 ? .06 : 0),
      sourceX: x - side * emitterX * size, sourceY: y + emitterY * size,
      targetX: 640 + side * 88 * Math.cos(theta), targetY: 115 + 88 * Math.sin(theta),
    };
  }));
}

export type Guard = ReturnType<typeof honorGuard>[number];
