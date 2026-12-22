import { useMemo } from "react";

import { isSISTechnicianCourseUnlocked } from "../../content/upgrades";
import {
  previewQuickTeacherTraining,
  startAllQuickTeacherTrainings,
  type QuickTrainingKind,
  type QuickTrainingPreview,
} from "../../game/quickTeacherTraining";
import { useGameSelector } from "../../game/GameStateContext";
import type { GameState } from "../../game/types";

export interface QuickTrainingMax {
  started: number;
  cost: number;
}

export interface QuickTrainingPlan {
  next?: QuickTrainingPreview;
  max: QuickTrainingMax;
}

// La simulazione dipende dalle risorse e dai corsi, non dal tempo di animazione della scheda.
const selectState = (state: GameState) => state;
const COURSE_INPUTS = [
  "automation", "collaboratorManagement", "collaborators", "contacts", "debt", "equipment",
  "network", "tutorial", "unlocks", "upgrades",
] as const;

function sameCourseInputs(a: GameState, b: GameState) {
  return a.school.euros === b.school.euros &&
    a.school.currentMonth === b.school.currentMonth &&
    a.school.peakActiveMembers === b.school.peakActiveMembers &&
    COURSE_INPUTS.every((key) => a[key] === b[key]);
}

function previewCourses(state: GameState, kind: QuickTrainingKind): QuickTrainingPlan {
  const next = previewQuickTeacherTraining(state, kind, state.lastSavedAt);
  // Conserva solo il riepilogo, senza tenere in memoria la partita simulata.
  if (!next?.affordable) return { next, max: { started: 0, cost: 0 } };
  const { started, cost } = startAllQuickTeacherTrainings(state, kind, state.lastSavedAt);
  return { next, max: { started, cost } };
}

export function useQuickTrainingPreviews(override: GameState | undefined, enabled: boolean) {
  const state = useGameSelector(selectState, override, sameCourseInputs);
  return useMemo(() => enabled ? {
    instructor: previewCourses(state, "instructor"),
    technician: isSISTechnicianCourseUnlocked(state.upgrades) ? previewCourses(state, "technician") : undefined,
  } : undefined, [state, enabled]);
}
