import {
  getAvailableForms,
  getFormDefinition,
  getFormTrainingCount,
  getInstructorFormCost,
  getInstructorQualificationCost,
  getStudentFormCost,
  hasOwnInstructorCourse,
  needsCourseXRecovery,
  type FormDefinition,
  type FormStudent,
} from "../../content/forms";
import {
  areAllFormBranchesUnlocked,
  getAnnualFormTrainingLimit,
  getInstructorBranchCapacityBonus,
  isCourseXUnlocked,
} from "../../content/upgrades";
import { getFormTrainingYear, isSummerBreak } from "../../game/calendar";
import { countTeacherCoverage, type QuickTrainingKind } from "../../game/quickTeacherTraining";
import { selectAvailableInstructor } from "../../game/selectors";
import { getQualifyingCourseCost } from "../../game/tutorialScholarship";
import type { Collaborator, FormId, FormTrainingStartMode, GameState } from "../../game/types";
import { countQualifiedInstructors } from "./instructorGroupPresentation";
import type { TrainingOption } from "./TrainingOptionPicker";

interface CourseCoverage {
  qualified: Map<FormId, number>;
  total: Map<FormId, number>;
}

// Le righe del Centro didattico condividono lo stesso elenco di collaboratori.
const coverageCache = new WeakMap<readonly Collaborator[], Partial<Record<QuickTrainingKind, CourseCoverage>>>();

function getCourseCoverage(collaborators: readonly Collaborator[], role: QuickTrainingKind): CourseCoverage {
  const cached = coverageCache.get(collaborators) ?? {};
  if (!cached[role]) {
    const instructors = collaborators.filter((person) => person.assignment === "instructor");
    cached[role] = {
      qualified: countQualifiedInstructors(instructors, role),
      total: countTeacherCoverage(instructors, role),
    };
    coverageCache.set(collaborators, cached);
  }
  return cached[role];
}

/** Stesso conteggio dell'Ufficio formazione, con i titoli in arrivo indicati a parte. */
export function rankTeacherCourses<T extends TrainingOption>(
  options: readonly T[],
  collaborators: readonly Collaborator[],
  role: QuickTrainingKind,
) {
  const { qualified, total } = getCourseCoverage(collaborators, role);
  const projectedCount = (option: T) => total.get(option.definition.id) ?? 0;
  return [...options].sort((a, b) =>
    // Mantiene i gruppi «Da abilitare» e «Nuove Forme» e l'ordine originale a parità di copertura.
    Number(b.qualification ?? false) - Number(a.qualification ?? false) || projectedCount(a) - projectedCount(b)
  ).map((option) => {
    const count = qualified.get(option.definition.id) ?? 0;
    const projected = projectedCount(option);
    return {
      ...option,
      coverage: role === "technician" || option.qualification
        ? projected === 0 ? "uncovered" as const : "covered" as const
        : undefined,
      qualified: { count, role, pending: projected - count },
    };
  });
}

export interface TrainingDefinitions {
  /** Forme già conosciute senza attestato: «Abilita». */
  qualification: FormDefinition[];
  /** Tutto quello che si può avviare adesso, abilitazioni comprese. */
  available: FormDefinition[];
  annualTrainingAvailable: boolean;
}

/**
 * What a person can start right now, the same list the Formazione column
 * shows. Lives here so the Centro didattico counter can't drift from it.
 */
export function getTrainingDefinitions(
  state: Pick<GameState, "school" | "upgrades">,
  student: FormStudent,
  collaborator: Collaborator | undefined,
  trainingMode: FormTrainingStartMode = "standard",
): TrainingDefinitions {
  const trainingYear = getFormTrainingYear(state.school.currentMonth);
  const annualTrainingLimit = getAnnualFormTrainingLimit(state.upgrades);
  const courseXUnlocked = isCourseXUnlocked(state.upgrades);
  const recoveryPending = courseXUnlocked && needsCourseXRecovery(student.forms);
  const annualTrainingAvailable = getFormTrainingCount(student, trainingYear) < annualTrainingLimit;
  const isInstructor = trainingMode === "standard" && collaborator?.assignment === "instructor";
  const summerBreak = isSummerBreak(state.school.currentMonth);
  if (summerBreak && !isInstructor) return { qualification: [], available: [], annualTrainingAvailable };

  // The Corso Istruttori has its own slot (13/10/2026): one at a time, beside the course as allievo.
  const qualification = isInstructor && !collaborator.instructorCourse
    ? collaborator.forms.flatMap((formId) => {
        const definition = getFormDefinition(formId);
        return definition && hasOwnInstructorCourse(formId) &&
            (courseXUnlocked || formId !== "course-x") &&
            !recoveryPending &&
            !collaborator.instructorForms.includes(formId)
          ? [definition]
          : [];
      })
    : [];
  const unrestrictedFormBranches = areAllFormBranchesUnlocked(state.upgrades);
  const branchCapacity = unrestrictedFormBranches
    ? 3
    : collaborator?.assignment === "instructor"
      ? Math.min(3, 1 + getInstructorBranchCapacityBonus(state.upgrades))
      : undefined;
  const learnedBranches = new Set(collaborator?.forms.flatMap((formId) => {
    const branch = getFormDefinition(formId)?.branch;
    return branch ? [branch] : [];
  }) ?? []);
  const newForms = annualTrainingAvailable
    ? getAvailableForms(
        student,
        trainingYear,
        branchCapacity,
        !unrestrictedFormBranches && collaborator?.assignment !== "instructor",
        annualTrainingLimit,
        courseXUnlocked,
      ).filter((definition) =>
        unrestrictedFormBranches ||
        !definition.branch ||
        learnedBranches.size > 0 ||
        !collaborator?.formBranchPreferences?.length ||
        collaborator.formBranchPreferences.includes(definition.branch)
      )
    : [];
  const available = summerBreak
    ? [...qualification, ...newForms.filter((definition) => hasOwnInstructorCourse(definition.id))]
    : [...qualification, ...newForms];
  return { qualification, available, annualTrainingAvailable };
}

/**
 * Forme per cui un Istruttore può fare il Corso Tecnici SIS: abilitato da
 * Istruttore, non ancora Tecnico. Usata dal controllo SIS e dal contatore della card.
 */
export function getTechnicianCourseDefinitions(
  collaborator: Collaborator,
  courseXUnlocked: boolean,
): FormDefinition[] {
  if (courseXUnlocked && needsCourseXRecovery(collaborator.forms)) return [];
  return collaborator.forms.flatMap((formId) => {
    const definition = getFormDefinition(formId);
    // Never Corso X: its Tecnico title comes from Forma 1 + Forma 2 (courseXTitles.ts).
    return definition &&
      hasOwnInstructorCourse(formId) &&
      collaborator.instructorForms.includes(formId) &&
      !(collaborator.technicianForms ?? []).includes(formId)
      ? [definition]
      : [];
  });
}

/** Stessa offerta nella scheda e nel Centro didattico, anche quando insegna un collega. */
export function getTrainingOffer(
  state: GameState,
  personId: string,
  collaborator: Collaborator | undefined,
  definition: FormDefinition,
  qualification: boolean,
  mode: FormTrainingStartMode,
) {
  const { cost, id } = definition;
  if (qualification) {
    return { action: "Abilita", cost: getQualifyingCourseCost(state, getInstructorQualificationCost(cost), id) };
  }
  if (!isSummerBreak(state.school.currentMonth) && selectAvailableInstructor(state, id, personId)) {
    return { action: "Impara", cost: getStudentFormCost(cost) };
  }
  if (mode === "standard" && collaborator?.assignment === "instructor" && hasOwnInstructorCourse(id)) {
    return { action: "Impara e abilita", cost: getQualifyingCourseCost(state, getInstructorFormCost(cost), id) };
  }
  return { action: "Impara", cost };
}
