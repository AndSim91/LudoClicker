import { FORM_DEFINITIONS, getFormDefinition } from "../../../content/forms";
import { getAthleteWeapon, getTechniqueForms, NUMERIC_FORM_BY_ID } from "../../../game/athleteStats";
import { COMPLEX_TECHNIQUES, SAPD_FORMS } from "../../../game/styleJudging";
import type { Contact, FormBranch, FormId } from "../../../game/types";
import { FIRST_FORM_STRIKES, headStrike, LATERAL_CUT, STRIKES, type BoutMoment, type BoutSide, type BoutStrike } from "../../arena/boutChoreography";
import { memberProfile, type Member, type Student } from "../../people/memberProfile";

export interface DuelFighter {
  member: Member;
  name: string;
  weapon: FormBranch;
  forms: FormId[];
  sequence: string[];
  owned?: readonly string[];
}

export type Lineup = Record<BoutSide, DuelFighter>;

export const PRACTICE: Lineup = {
  a: {
    member: { id: "wiki-viola", gender: "female", rarity: "common" },
    name: "Viola", weapon: "Spada Lunga", forms: ["form-1", "form-4-long"], sequence: [""],
  },
  b: {
    member: { id: "wiki-leo", gender: "male", rarity: "common" },
    name: "Leo", weapon: "Doppia spada corta", forms: ["form-3-double", "form-5-double"], sequence: [""],
  },
};

export function schoolFighter(member: Contact, student: Student, owned: readonly string[]): DuelFighter {
  const weapon = getAthleteWeapon(student.forms, student.formBranchPreferences);
  const forms = getTechniqueForms(student.forms, weapon);
  return {
    member, name: `${member.firstName} ${member.lastName}`, owned, weapon,
    forms: forms.length ? forms : ["form-1"], sequence: [""],
  };
}

export function duelProfile({ member, forms, weapon, owned }: DuelFighter) {
  return memberProfile(member, { forms, formBranchPreferences: [weapon] }, "practice", owned);
}

const allForms = FORM_DEFINITIONS.map(({ id }) => id);
export const weaponForms = (weapon: FormBranch) => getTechniqueForms(allForms, weapon);

export interface DuelTechnique {
  label: string;
  group?: "first" | "other";
  strike?: BoutStrike;
  moment?: BoutMoment;
}

// Come in finale, le tecniche di stile usano il movimento della loro Forma.
export function techniques(forms: readonly FormId[]): DuelTechnique[] {
  const options: DuelTechnique[] = [];
  if (forms.includes("form-1")) {
    for (const strike of FIRST_FORM_STRIKES) options.push({ label: strike.name, strike, group: "first" });
  }
  if (forms.some(id => id !== "form-1")) {
    for (const strike of [...STRIKES, LATERAL_CUT]) options.push({ label: strike.name, strike, group: "other" });
  }
  options.push({ label: "Disarmo", moment: { kind: "SAPD", name: "Disarmo" } });
  for (const id of forms) {
    const form = getFormDefinition(id);
    const motionForm = NUMERIC_FORM_BY_ID[id];
    if (!form || !motionForm) continue;
    const strike = (!form.branch || form.branch === "Spada Lunga") && headStrike(motionForm);
    if (strike) options.push({ label: `${strike.name} · F${motionForm}`, strike });
    const add = (name: string, kind: BoutMoment["kind"]) => options.push({
      label: `${name} · F${motionForm}`, moment: { name, kind, motionForm, form: form.longName },
    });
    const complex = COMPLEX_TECHNIQUES[id] ?? [];
    for (const name of complex) add(name, "COM");
    for (const [name, required] of SAPD_FORMS) {
      if (required === id && !complex.includes(name)) add(name, "SAPD");
    }
  }
  return options;
}

export function changeForms(fighter: DuelFighter, weapon: FormBranch, selected: FormId[]): DuelFighter {
  const available = weaponForms(weapon);
  const compatible = available.filter(id => selected.some(old => NUMERIC_FORM_BY_ID[old] === NUMERIC_FORM_BY_ID[id]));
  const forms = compatible.length ? compatible : [available[0]];
  const options = techniques(forms);
  const sequence = fighter.sequence.map(name => options.some(option => option.label === name) ? name : "");
  return { ...fighter, weapon, forms, sequence };
}
