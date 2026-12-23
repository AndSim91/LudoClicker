import type {
  Collaborator,
  CollaboratorAssignment,
  FormId,
  FormBranch,
  FormTraining,
  FormTrainingStartMode,
  PersonRarity,
  TrainingCourseId,
} from "../game/types";
import { PERSON_RARITIES } from "./rarities";
import { getCollaboratorMasteryDefinition, getCollaboratorMasteryMultiplier } from "./mastery";

export type { FormBranch } from "../game/types";

export interface FormStudent {
  forms: FormId[];
  assignment?: CollaboratorAssignment;
  rarity: PersonRarity;
  formBranchPreferences?: FormBranch[];
  training?: FormTraining;
  lastFormTrainingYear?: number;
  formTrainingYearCount?: number;
}

export interface FormDefinition {
  id: FormId;
  longName: string;
  shortName: string;
  branch?: FormBranch;
  cost: number;
  durationMs: number;
  prerequisite?: FormId;
  anyPrerequisite?: FormId[];
  /** What the Form adds to the athlete (FORM_STAT_BONUSES in athleteStats.ts). */
  bonusLabel?: string;
  requiredSwords: number;
  loadPerSword: number;
}

export const FORM_DEFINITIONS: FormDefinition[] = [
  { id: "form-1", longName: "Forma 1", shortName: "F1", cost: 50, durationMs: 20_000, bonusLabel: "+10% Arena e Stile", requiredSwords: 1, loadPerSword: 10 },
  { id: "course-x", longName: "Corso X", shortName: "CX", cost: 100, durationMs: 25_000, prerequisite: "form-1", bonusLabel: "+10% Arena e Stile", requiredSwords: 1, loadPerSword: 10 },
  { id: "form-2", longName: "Forma 2", shortName: "F2", cost: 250, durationMs: 30_000, prerequisite: "course-x", bonusLabel: "+10% Arena e Stile", requiredSwords: 1, loadPerSword: 10 },
  { id: "course-y", longName: "Corso Y", shortName: "CY", cost: 500, durationMs: 35_000, prerequisite: "form-2", bonusLabel: "+5% Arena e Stile", requiredSwords: 2, loadPerSword: 10 },
  { id: "form-3-long", longName: "Forma 3 Spada Lunga", shortName: "F3L", branch: "Spada Lunga", cost: 1_000, durationMs: 40_000, prerequisite: "course-y", bonusLabel: "+5% Arena e Stile", requiredSwords: 1, loadPerSword: 10 },
  { id: "form-4-long", longName: "Forma 4 Spada Lunga", shortName: "F4L", branch: "Spada Lunga", cost: 1_500, durationMs: 45_000, prerequisite: "form-3-long", bonusLabel: "+5% Arena e Stile", requiredSwords: 1, loadPerSword: 10 },
  { id: "form-5-long", longName: "Forma 5 Spada Lunga", shortName: "F5L", branch: "Spada Lunga", cost: 2_000, durationMs: 50_000, prerequisite: "form-4-long", bonusLabel: "+5% Arena e Stile", requiredSwords: 1, loadPerSword: 32 },
  { id: "form-3-staff", longName: "Forma 3 Staffa", shortName: "F3S", branch: "Staffa", cost: 1_000, durationMs: 40_000, prerequisite: "course-y", bonusLabel: "+7,5% Arena · +2,5% Stile", requiredSwords: 2, loadPerSword: 10 },
  { id: "form-4-staff", longName: "Forma 4 Staffa", shortName: "F4S", branch: "Staffa", cost: 1_500, durationMs: 45_000, prerequisite: "form-3-staff", bonusLabel: "+7,5% Arena · +2,5% Stile", requiredSwords: 2, loadPerSword: 10 },
  { id: "form-5-staff", longName: "Forma 5 Staffa", shortName: "F5S", branch: "Staffa", cost: 2_000, durationMs: 50_000, prerequisite: "form-4-staff", bonusLabel: "+7,5% Arena · +2,5% Stile", requiredSwords: 2, loadPerSword: 32 },
  { id: "form-3-double", longName: "Forma 3 Doppie Spade Corte", shortName: "F3D", branch: "Doppia spada corta", cost: 1_000, durationMs: 40_000, prerequisite: "course-y", bonusLabel: "+2,5% Arena · +7,5% Stile", requiredSwords: 2, loadPerSword: 10 },
  { id: "form-4-double", longName: "Forma 4 Doppie Spade Corte", shortName: "F4D", branch: "Doppia spada corta", cost: 1_500, durationMs: 45_000, prerequisite: "form-3-double", bonusLabel: "+2,5% Arena · +7,5% Stile", requiredSwords: 2, loadPerSword: 10 },
  { id: "form-5-double", longName: "Forma 5 Doppie Spade Corte", shortName: "F5D", branch: "Doppia spada corta", cost: 2_000, durationMs: 50_000, prerequisite: "form-4-double", bonusLabel: "+2,5% Arena · +7,5% Stile", requiredSwords: 2, loadPerSword: 32 },
  { id: "form-6", longName: "Forma 6", shortName: "F6", cost: 3_000, durationMs: 60_000, anyPrerequisite: ["form-5-long", "form-5-staff", "form-5-double"], bonusLabel: "+10% Arena e Stile", requiredSwords: 2, loadPerSword: 20 },
  { id: "form-7", longName: "Forma 7", shortName: "F7", cost: 5_000, durationMs: 75_000, prerequisite: "form-6", bonusLabel: "+10% Arena e Stile", requiredSwords: 3, loadPerSword: 20 },
];

export function getAgonistCourseRequiredSwords(forms: FormId[]): number {
  if (forms.includes("form-7")) return 3;
  if (
    forms.includes("form-6") ||
    forms.some((formId) => formId.includes("-staff") || formId.includes("-double")) ||
    forms.includes("course-y")
  ) return 2;
  return 1;
}

const FORM_IDS = new Set<FormId>(FORM_DEFINITIONS.map((definition) => definition.id));

export function isUniqueFormIdList(value: unknown): value is FormId[] {
  if (!Array.isArray(value)) return false;
  const seen = new Set<FormId>();
  for (const entry of value) {
    if (typeof entry !== "string" || !FORM_IDS.has(entry as FormId) || seen.has(entry as FormId)) {
      return false;
    }
    seen.add(entry as FormId);
  }
  return true;
}

export const FORM_BRANCHES: FormBranch[] = ["Spada Lunga", "Staffa", "Doppia spada corta"];

export const BRANCH_FORM_IDS: Record<FormBranch, FormId[]> = {
  "Spada Lunga": ["form-3-long", "form-4-long", "form-5-long"],
  Staffa: ["form-3-staff", "form-4-staff", "form-5-staff"],
  "Doppia spada corta": ["form-3-double", "form-4-double", "form-5-double"],
};

export function getFormDefinition(id: FormId) {
  return FORM_DEFINITIONS.find((definition) => definition.id === id);
}

export function getVisibleForms(
  forms: readonly FormId[],
  courseXUnlocked: boolean,
): FormId[] {
  return courseXUnlocked
    ? [...forms]
    : forms.filter((formId) => formId !== "course-x");
}

export function needsCourseXRecovery(forms: readonly FormId[]): boolean {
  return !forms.includes("course-x") && forms.some((formId) =>
    formId !== "form-1" && formId !== "course-x"
  );
}

/** La stessa persona può studiare da allievo o seguire il percorso Istruttori. */
export function followsCourseXPath(
  unlocked: boolean,
  assignment: CollaboratorAssignment | undefined,
  mode: FormTrainingStartMode = "standard",
): boolean {
  return unlocked && (mode === "student-only" || assignment !== "instructor");
}

export const AGONIST_COURSE_ID = "agonist-course" as const;

export function isAgonistCourse(id: TrainingCourseId): id is typeof AGONIST_COURSE_ID {
  return id === AGONIST_COURSE_ID;
}

export function getTrainingCourseTitle(
  id: TrainingCourseId,
  agonistCourseUnlocked = true,
  agonistCourseGrantsStats?: boolean,
): string {
  if (!isAgonistCourse(id)) return getFormDefinition(id)?.longName ?? "Formazione";
  const grantsStats = agonistCourseGrantsStats ?? agonistCourseUnlocked;
  return grantsStats ? "Corso Agonisti" : "Arena Tecnica";
}

export function isInstructorForm(formId: TrainingCourseId): formId is FormId {
  if (isAgonistCourse(formId)) return false;
  return FORM_DEFINITIONS.some((definition) => definition.id === formId);
}

/**
 * Forms with a course to become their Istruttore. Corso X has none: its title
 * comes from Forma 1 + Forma 2 (src/game/courseXTitles.ts). Teaching Corso X
 * still needs the title, so `isInstructorForm` stays true for it.
 */
export function hasOwnInstructorCourse(formId: TrainingCourseId): formId is FormId {
  return isInstructorForm(formId) && formId !== "course-x";
}

/** Il titolo derivato permette di insegnare X anche senza il corso da allievo. */
export function hasTeachingQualification(teacher: Collaborator, formId: FormId): boolean {
  return teacher.instructorForms.includes(formId) &&
    (formId === "course-x" || teacher.forms.includes(formId));
}

export function getInstructorFormCost(cost: number): number {
  return Math.round(cost * 3.5 * 100) / 100;
}

export function getInstructorQualificationCost(cost: number): number {
  return Math.round(cost * 2.5 * 100) / 100;
}

export function getInternalInstructorQualificationCost(cost: number): number {
  return Math.round(getInstructorQualificationCost(cost) * 0.75 * 100) / 100;
}

export function getTechnicianCourseCost(cost: number): number {
  return Math.round(cost * 10 * 100) / 100;
}

// 15/10/2026: Corso Istruttori 300% (e-Learning 200%, `eLearningInstructorDurationShare`),
// «Impara e abilita» 100% + 300%, Corso Tecnici SIS 500% of the Form.
export function getInstructorQualificationDuration(durationMs: number): number {
  return Math.round(durationMs * 3);
}

export function getInstructorFormDuration(durationMs: number): number {
  return durationMs + getInstructorQualificationDuration(durationMs);
}

export function getTechnicianCourseDuration(durationMs: number): number {
  return Math.round(durationMs * 5);
}

export function getStudentFormCost(cost: number): number {
  return Math.round(cost * 0.75 * 100) / 100;
}

/** «Impara e abilita» occupa il posto da allievo anche durante la seconda fase. */
export function hasPendingInstructorQualification(person: Collaborator, formId: FormId): boolean {
  const { training, instructorCourse } = person;
  if (instructorCourse?.formId === formId) return true;
  if (training?.formId !== formId) return false;
  if (training.trainingTrack) return training.trainingTrack === "combined-instructor" ||
    training.trainingTrack === "instructor";
  // Vecchi salvataggi e richieste in attesa di spade senza percorso esplicito.
  return Boolean(training.includesInstructorCertification ||
    (!training.requestedInstructorId && !training.instructorId));
}

export function getMissingInstructorForms(collaborator: Collaborator): FormId[] {
  const certified = new Set(collaborator.instructorForms);
  const missing = collaborator.forms.filter((formId) =>
    hasOwnInstructorCourse(formId) && !certified.has(formId) &&
      !hasPendingInstructorQualification(collaborator, formId),
  );
  const trainingFormId = collaborator.training?.formId;
  if (
    trainingFormId &&
    hasOwnInstructorCourse(trainingFormId) &&
    !collaborator.instructorForms.includes(trainingFormId) &&
    !hasPendingInstructorQualification(collaborator, trainingFormId) &&
    !missing.includes(trainingFormId)
  ) {
    missing.push(trainingFormId);
  }
  return missing;
}

export function getInstructorConversionCost(collaborator: Collaborator): number {
  const cost = getMissingInstructorForms(collaborator).reduce(
    (total, formId) => total + getInstructorQualificationCost(getFormDefinition(formId)?.cost ?? 0),
    0,
  );
  return Math.round(cost * 100) / 100;
}

export function getChosenFormBranch(forms: FormId[]): FormBranch | undefined {
  return (Object.entries(BRANCH_FORM_IDS) as Array<[FormBranch, FormId[]]>).find(([, ids]) =>
    ids.some((id) => forms.includes(id)),
  )?.[0];
}

/** Il primo ramo deve rispettare le preferenze anche per gli Istruttori. */
export function isInitialBranchCompatible(
  student: FormStudent | undefined,
  definition: FormDefinition,
  unrestricted: boolean,
): boolean {
  return unrestricted || !definition.branch || !student?.formBranchPreferences?.length ||
    student.formBranchPreferences.includes(definition.branch) || Boolean(getChosenFormBranch(student.forms));
}

export function hasFormPrerequisites(
  forms: readonly FormId[],
  definition: FormDefinition,
  includesCourseX: boolean,
): boolean {
  const prerequisite = definition.id === "form-2" && !includesCourseX
    ? "form-1"
    : definition.prerequisite;
  return (!prerequisite || forms.includes(prerequisite)) &&
    (!definition.anyPrerequisite || definition.anyPrerequisite.some((id) => forms.includes(id)));
}

export function canTrainForm(
  student: FormStudent,
  definition: FormDefinition,
  currentYear?: number,
  maximumBranches = student.formBranchPreferences?.length ?? 1,
  restrictToPreferences = true,
  annualTrainingLimit = 1,
  courseXUnlocked = true,
  mode: FormTrainingStartMode = "standard",
) {
  if (student.forms.includes(definition.id) || student.training) return false;
  const includesCourseX = followsCourseXPath(courseXUnlocked, student.assignment, mode);
  if (!includesCourseX && definition.id === "course-x") return false;
  if (
    includesCourseX &&
    needsCourseXRecovery(student.forms) &&
    definition.id !== "course-x"
  ) return false;
  if (
    typeof currentYear === "number" &&
    getFormTrainingCount(student, currentYear) >= annualTrainingLimit
  ) return false;
  if (!hasFormPrerequisites(student.forms, definition, includesCourseX)) return false;
  if (definition.branch) {
    if (
      restrictToPreferences &&
      student.formBranchPreferences?.length &&
      !student.formBranchPreferences.includes(definition.branch)
    ) return false;
    const learnedBranches = new Set(
      student.forms.flatMap((formId) => {
        const branch = getFormDefinition(formId)?.branch;
        return branch ? [branch] : [];
      }),
    );
    if (!learnedBranches.has(definition.branch) && learnedBranches.size >= maximumBranches) {
      return false;
    }
  }
  return true;
}

export function getAvailableForms(
  student: FormStudent,
  currentYear?: number,
  maximumBranches?: number,
  restrictToPreferences?: boolean,
  annualTrainingLimit?: number,
  courseXUnlocked = true,
  mode: FormTrainingStartMode = "standard",
) {
  return FORM_DEFINITIONS.filter((definition) =>
    canTrainForm(
      student,
      definition,
      currentYear,
      maximumBranches,
      restrictToPreferences,
      annualTrainingLimit,
      courseXUnlocked,
      mode,
    )
  );
}

export function getFormTrainingCount(student: FormStudent, trainingYear: number): number {
  if (student.lastFormTrainingYear !== trainingYear) return 0;
  return Math.max(1, student.formTrainingYearCount ?? 1);
}

/**
 * La Preparazione atletica è un compito di riserva degli Istruttori: conta la
 * loro Maestria da Istruttore. Dal 06/10 le Forme non danno più bonus ai
 * collaboratori; quel valore è passato alla Maestria.
 */
export function getInstructorAthleticPreparationProductivity(
  collaborator: Collaborator,
): number {
  return PERSON_RARITIES[collaborator.rarity].collaboratorProductivityMultiplier *
    getCollaboratorMasteryMultiplier(collaborator.mastery?.instructor ?? 0);
}

/** Rarity only: the Forms no longer add to the work of collaborators (06/10). */
export function getCollaboratorBaseProductivity(collaborator: Collaborator) {
  return PERSON_RARITIES[collaborator.rarity].collaboratorProductivityMultiplier;
}

export function getCollaboratorProductivity(
  collaborator: Collaborator,
  assignment: CollaboratorAssignment = collaborator.assignment,
) {
  const masteryMultiplier = assignment
    ? getCollaboratorMasteryMultiplier(collaborator.mastery?.[assignment] ?? 0)
    : 1;
  return getCollaboratorBaseProductivity(collaborator) * masteryMultiplier;
}

/** «Bonus attivo» in the collaborator card: the yield in the current sector. */
export function getCollaboratorBonusSummary(
  collaborator: Collaborator,
  sectorLabel: string,
  productivity: number,
): string {
  if (!collaborator.assignment) return "Nessun incarico";
  const mastery = getCollaboratorMasteryDefinition(collaborator.mastery?.[collaborator.assignment] ?? 0);
  const yieldLabel = productivity.toLocaleString("it-IT", {
    maximumFractionDigits: 3,
  });
  return `${sectorLabel} ×${yieldLabel} · ${mastery.name} +${Math.round(mastery.multiplier * 100)}%`;
}
