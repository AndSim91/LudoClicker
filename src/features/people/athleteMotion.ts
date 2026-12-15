import { getFormDefinition } from "../../content/forms";
import { getAthleteWeapon } from "../../game/athleteStats";
import type { FormBranch, FormId, TrainingCourseId } from "../../game/types";
import { getHighestFormLevel } from "../../game/formulas";
import { athleteUniform, type AthleteUniform } from "./athleteUniform";
import type { Arm, Point } from "./athleteShape";

export type MotionForm = 1 | 2 | 3 | 4 | 5 | 6 | 7;
export interface AthleteProfile {
  uniform: AthleteUniform;
  form: MotionForm;
  branch?: FormBranch;
}
export type PairProfiles = [AthleteProfile, AthleteProfile];
export const NOVICE: AthleteProfile = { uniform: "novice", form: 1 };

// X e Y cambiano il percorso, ma non sono Forme numeriche. A lezione prevale
// la Forma in studio, anche quando si riparte da un altro ramo.
export function athleteProfile(forms: readonly FormId[], id: string, course?: TrainingCourseId, preferences?: readonly FormBranch[]): AthleteProfile {
  const lesson = course && course !== "agonist-course" ? course : undefined;
  const studying = lesson ? getHighestFormLevel([lesson]) : 0;
  const level = studying || getHighestFormLevel([...forms]) || (course === "course-y" || forms.includes("course-y") ? 2 : 1);
  const branch = level < 3 ? undefined
    : (lesson && getFormDefinition(lesson)?.branch) ?? getAthleteWeapon(forms, preferences);
  return { uniform: athleteUniform(forms, id, course), form: level as MotionForm, branch };
}

export { specialty } from "./athleteEquipment";

// La posa del polso serve sia al disegno sia al calcolo del passo di ogni atleta.
export const FORM_MOTION = {
  1: { stance: 8,  wrist: [14, 116], arm: 7.8, joined: true  },
  2: { stance: 10, wrist: [19, 112], arm: 9.6, joined: false },
  3: { stance: 6,  wrist: [12, 113], arm: 7.6, joined: true  },
  4: { stance: 9,  wrist: [17, 114], arm: 10,  joined: false },
  5: { stance: 12, wrist: [21, 112], arm: 8.5, joined: false },
  6: { stance: 7,  wrist: [14, 117], arm: 8.8, joined: true  },
  7: { stance: 11, wrist: [16, 113], arm: 7.2, joined: true  },
} as const;

export function joinedHands(form: MotionForm, guard: boolean) {
  return FORM_MOTION[form].joined || (form === 5 && guard);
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

/** Le spalle restano fisse e i gomiti seguono i polsi anche durante lo scambio. */
export function poseArms(x: number, f: 1 | -1, form: MotionForm, hand: Point, tip: Point, joined: boolean): Arm[] {
  const front = bentArm([x + (joined ? 6.7 : 5.5) * f, 107], hand, f, FORM_MOTION[form].arm);
  if (!joined) return [front];
  const dx = tip[0] - hand[0];
  const dy = tip[1] - hand[1];
  const k = 5.4 / (Math.hypot(dx, dy) || 1);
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
