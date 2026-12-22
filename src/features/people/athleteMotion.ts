import { BRANCH_FORM_IDS, getFormDefinition } from "../../content/forms";
import type { AthleteGender, HairStyle } from "../../content/athleteLooks";
import type { GymRarity } from "../../content/gymStages";
import type { HiltId } from "../../content/hilts";
import { getAthleteWeapon, getTechniqueForms, NUMERIC_FORM_BY_ID, type NumericForm } from "../../game/athleteStats";
import type { FormBranch, FormId, TrainingCourseId } from "../../game/types";
import { athleteUniform, type AthleteUniform } from "./athleteUniform";
import type { Arm, Point } from "./athleteShape";
import { LONG_HAND_OFFSET, STAFF_HAND_OFFSET, type Specialty } from "./athleteEquipment";

export type MotionForm = NumericForm;
export interface AthleteProfile {
  uniform: AthleteUniform;
  form: MotionForm;
  branch?: FormBranch;
  /** Dalla più avanzata alle precedenti. I profili di scena a Forma fissa usano solo form. */
  repertoire?: readonly MotionForm[];
  gender?: AthleteGender;
  hair?: HairStyle;
  hilt?: HiltId;
}
export type PairProfiles = [AthleteProfile, AthleteProfile];
export const NOVICE: AthleteProfile = { uniform: "novice", form: 1 };

function fightingProfile(forms: readonly FormId[], weapon: FormBranch, uniform: AthleteUniform): AthleteProfile {
  const repertoire = getTechniqueForms(forms, weapon).reverse().map(id => NUMERIC_FORM_BY_ID[id]!);
  const form = repertoire[0] ?? (forms.includes("course-y") ? 2 : 1);
  return { uniform, form, branch: form < 3 ? undefined : weapon, ...(repertoire.length > 1 && { repertoire }) };
}

// In allenamento libero conta il primo ramo preferito già praticato.
// La lezione in corso determina la divisa, ma non sblocca tecniche in anticipo.
export function practiceProfile(forms: readonly FormId[], id: string, course?: TrainingCourseId, preferences: readonly FormBranch[] = [], rarity?: GymRarity): AthleteProfile {
  const preferred = preferences.find((branch) => BRANCH_FORM_IDS[branch]?.some((form) => forms.includes(form)));
  return fightingProfile(forms, preferred ?? getAthleteWeapon(forms), athleteUniform(forms, id, course, rarity));
}

// X e Y cambiano il percorso, ma non sono Forme numeriche. A lezione prevale
// la Forma in studio, anche quando si riparte da un altro ramo.
export function athleteProfile(forms: readonly FormId[], id: string, course?: TrainingCourseId, preferences?: readonly FormBranch[], rarity?: GymRarity): AthleteProfile {
  const lesson = course && course !== "agonist-course" ? course : undefined;
  const studying = lesson && NUMERIC_FORM_BY_ID[lesson];
  const uniform = athleteUniform(forms, id, course, rarity);
  if (lesson && studying) {
    const branch = studying < 3 ? undefined : getFormDefinition(lesson)?.branch ?? "Spada Lunga";
    return { uniform, form: studying, branch };
  }
  return fightingProfile(forms, getAthleteWeapon(forms, preferences), uniform);
}

export { specialty } from "./athleteEquipment";

// Il polso guida anche il calcolo del passo. In guardia il ciclo è in millisecondi,
// l'angolo in gradi e il sollevamento nelle coordinate del disegno.
export const FORM_MOTION = {
  1: { stance: 8,  wrist: [14, 116], arm: 7.8, joined: true,  guard: { ms: 3200, angle: 3,   lift: .45 } },
  2: { stance: 10, wrist: [19, 112], arm: 9.6, joined: false, guard: { ms: 2550, angle: 5.8, lift: .55 } },
  3: { stance: 6,  wrist: [12, 113], arm: 7.6, joined: true,  guard: { ms: 3650, angle: 2.2, lift: .28 } },
  4: { stance: 9,  wrist: [17, 114], arm: 10,  joined: false, guard: { ms: 2000, angle: 4.8, lift: .95 } },
  5: { stance: 12, wrist: [21, 112], arm: 8.5, joined: false, guard: { ms: 2250, angle: 5.3, lift: .62 } },
  6: { stance: 7,  wrist: [14, 117], arm: 8.8, joined: true,  guard: { ms: 4150, angle: 3.4, lift: .5 } },
  7: { stance: 11, wrist: [16, 113], arm: 7.2, joined: true,  guard: { ms: 1650, angle: 4.3, lift: .64 } },
} as const;

// Durata dell'esercizio completo, compreso il recupero. Braccia, passi e
// cambio di mano seguono lo stesso ritmo anche con armi diverse.
export const DRILL_MS = { 1: 3600, 2: 4200, 3: 4800, 4: 4800, 5: 4300, 6: 5600, 7: 3300 } as const;

export function drillAmplitude(form: MotionForm, joined: boolean) {
  if (form === 3) return .48;
  if (form === 6) return .56;
  if (form === 7) return .84;
  return joined ? .65 : .85;
}

/** Una scelta visiva per azione. Non va ripetuta a ogni fotogramma. */
export const singleStaffAttack = (roll: () => number) => roll() < .2;

export const GUARD_HAND: Point = [11.5, 112];
export const GUARD_TIP: Point = [18, 76];

export function joinedHands(form: MotionForm, guard: boolean, special?: Specialty, singleStaff = false) {
  if (special === "staff") return guard || !singleStaff;
  if (special === "dual") return false;
  return FORM_MOTION[form].joined && !(form === 6 && guard);
}

/** Nelle pose basse delle doppie spade scende anche il polso, così le figure non si sovrappongono. */
export function attackWrist(form: MotionForm, dual: boolean, targetY = 0): Point {
  const [offset, height] = FORM_MOTION[form].wrist;
  if (!dual || targetY <= 128) return [offset, height];
  return [Math.min(offset, 17), Math.min(121, height + 7)];
}

// Gomito sul lato inferiore del segmento spalla-polso. Lo scorcio è più
// marcato per il braccio lontano. A piena estensione il gomito si distende.
function bentArm(shoulder: Point, wrist: Point, f: 1 | -1, length: number): Arm {
  const dx = wrist[0] - shoulder[0];
  const dy = wrist[1] - shoulder[1];
  const span = Math.hypot(dx, dy);
  const bend = f * Math.sqrt(Math.max(0, length ** 2 - (span / 2) ** 2)) / (span || 1);
  return [shoulder, [shoulder[0] + dx / 2 - dy * bend, shoulder[1] + dy / 2 + dx * bend], wrist];
}

export function leadingShoulder(x: number, f: 1 | -1, joined: boolean): Point {
  return [x + (joined ? 6.7 : 5.5) * f, 107];
}

/** Le spalle restano fisse e i gomiti seguono i polsi anche durante lo scambio. */
export function poseArms(x: number, f: 1 | -1, form: MotionForm, hand: Point, tip: Point, joined: boolean, special?: Specialty): Arm[] {
  if (joined && special === "staff") {
    // Il centro resta fisso nel riferimento dell'atleta, anche durante il mezzo giro.
    const dx = tip[0] - hand[0];
    const dy = tip[1] - hand[1];
    const k = STAFF_HAND_OFFSET / (Math.hypot(dx, dy) || 1);
    const wrist = (sign: number): Point => [hand[0] + sign * dx * k, hand[1] + sign * dy * k];
    return [
      bentArm(leadingShoulder(x, f, true), wrist(1), f, FORM_MOTION[form].arm),
      bentArm([x - 5.5 * f, 107], wrist(-1), f, form === 3 ? 10.3 : 11),
    ];
  }
  const front = bentArm(leadingShoulder(x, f, joined), hand, f, FORM_MOTION[form].arm);
  if (!joined) return [front];
  const dx = tip[0] - hand[0];
  const dy = tip[1] - hand[1];
  const k = LONG_HAND_OFFSET / (Math.hypot(dx, dy) || 1);
  const second: Point = [hand[0] - dx * k, hand[1] - dy * k];
  return [front, bentArm([x - 5.5 * f, 107], second, f, form === 3 ? 10.3 : 11)];
}

export type Acrobatics = "jump" | "roll";

/** I salti e le rotolate occupano solo le pause previste dalla coreografia. */
export function acrobatics(recovery: number, ms: number): Acrobatics | undefined {
  if (recovery === 0) return;
  if (recovery % 3 === 1) return "jump";
  if (recovery % 3 === 2 && ms >= 330) return "roll";
}
