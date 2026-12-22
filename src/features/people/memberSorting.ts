import { getAvailableForms, getTrainingCourseTitle } from "../../content/forms";
import type { AthleteImmunityContext } from "../../game/athleteImmunity";
import type { RenewalProtection } from "../../game/reputation";
import type { Collaborator, Contact } from "../../game/types";
import type { MemberPresentation } from "./peoplePresentation";

export type MemberSortKey =
  | "name"
  | "rarity"
  | "path"
  | "arena"
  | "style"
  | "status"
  | "next-form";

export type MemberSortDirection = "ascending" | "descending";

export interface MemberSort {
  key: MemberSortKey;
  direction: MemberSortDirection;
}

export interface MemberSortContext {
  currentTrainingYear: number;
  annualTrainingLimit: number;
  agonistCourseUnlocked: boolean;
  instructorBranchCapacity: number;
  unrestrictedFormBranches: boolean;
  immunityContext: AthleteImmunityContext;
  renewalProtection?: RenewalProtection;
  courseXUnlocked: boolean;
  /** Occhio del Maestro level: when Arena and Style are visible. */
  statsTier: number;
  /** Formazione (Reputation) on what the courses add. */
  formBonusMultiplier?: number;
  collaboratorsByContactId: ReadonlyMap<string, Collaborator>;
}

// Configurare il confronto locale una volta evita di farlo a ogni coppia di iscritti.
export const compareMemberText = new Intl.Collator("it", { numeric: true, sensitivity: "base" }).compare;

export function getMemberStudent(contact: Contact, context: MemberSortContext) {
  return context.collaboratorsByContactId.get(contact.id) ?? contact;
}

export function getMemberNextFormLabel(
  contact: Contact,
  context: MemberSortContext,
): string | null {
  const student = getMemberStudent(contact, context);
  if (student.training) {
    if (student.training.formId === "course-x" && !context.courseXUnlocked) {
      return "Formazione in corso";
    }
    return getTrainingCourseTitle(
      student.training.formId,
      context.agonistCourseUnlocked,
      student.training.agonistCourseGrantsStats,
    );
  }
  const collaborator = context.collaboratorsByContactId.get(contact.id);
  const branchCapacity = context.unrestrictedFormBranches
    ? 3
    : collaborator?.assignment === "instructor"
      ? context.instructorBranchCapacity
      : undefined;
  const nextForm = getAvailableForms(
    student,
    context.currentTrainingYear,
    branchCapacity,
    !context.unrestrictedFormBranches && collaborator?.assignment !== "instructor",
    context.annualTrainingLimit,
    context.courseXUnlocked,
    "student-only",
  )[0];
  if (!nextForm) return null;
  return nextForm.longName;
}

const RARITY_RANK: Record<Contact["rarity"], number> = {
  common: 0,
  rare: 1,
  "ultra-rare": 2,
  legendary: 3,
};

function getMemberRarityRank(contact: Contact): number {
  return contact.secretLegendaryId ? 4 : RARITY_RANK[contact.rarity];
}

function compareNullable<T>(
  left: T | null,
  right: T | null,
  compare: (leftValue: T, rightValue: T) => number,
  direction: MemberSortDirection,
): number {
  if (left === null && right === null) return 0;
  if (left === null) return 1;
  if (right === null) return -1;
  const comparison = compare(left, right);
  return direction === "ascending" ? comparison : -comparison;
}

const compareScores = (a: number, b: number) => a - b;

/** Ordina una copia delle righe già calcolate. A parità resta l'ordine della rubrica. */
export function sortMembers(
  members: MemberPresentation[],
  sort: MemberSort | null,
): MemberPresentation[] {
  if (!sort) return members;
  const { key, direction } = sort;
  const sign = direction === "ascending" ? 1 : -1;
  const rows = members.slice();
  switch (key) {
    case "name":
      return rows.sort((a, b) => sign * compareMemberText(a.name, b.name));
    case "rarity":
      return rows.sort((a, b) => sign * (getMemberRarityRank(a.contact) - getMemberRarityRank(b.contact)));
    case "path":
      return rows.sort((a, b) => sign * (
        a.visibleFormCount - b.visibleFormCount || compareMemberText(a.path, b.path)
      ));
    case "arena":
    case "style":
      return rows.sort((a, b) => compareNullable(
        a.preparation?.[key] ?? null, b.preparation?.[key] ?? null, compareScores, direction,
      ));
    case "status":
      return rows.sort((a, b) => sign * (a.permanence.departureRisk - b.permanence.departureRisk));
    case "next-form":
      return rows.sort((a, b) => compareNullable(a.nextForm, b.nextForm, compareMemberText, direction));
  }
}
