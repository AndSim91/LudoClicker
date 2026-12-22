import { isSISTechnicianCourseUnlocked } from "../content/upgrades";
import {
  previewQuickTeacherTraining,
  previewMaxQuickTeacherTraining,
  type QuickTrainingKind,
  type QuickTrainingPreview,
} from "./quickTeacherTraining";
import type { GameState } from "./types";

export interface QuickTrainingMax {
  started: number;
  cost: number;
}

export interface QuickTrainingPlan {
  next?: QuickTrainingPreview;
  max: QuickTrainingMax;
}

export interface TrainingPreviews {
  instructor: QuickTrainingPlan;
  technician?: QuickTrainingPlan;
}

function previewCourses(state: GameState, kind: QuickTrainingKind): QuickTrainingPlan {
  const next = previewQuickTeacherTraining(state, kind, state.lastSavedAt);
  if (!next?.affordable) return { next, max: { started: 0, cost: 0 } };
  return { next, max: previewMaxQuickTeacherTraining(state, kind, state.lastSavedAt) };
}

// Soltanto i preventivi della partita esatta, mai gli stati simulati.
export const trainingPreviews = new WeakMap<GameState, TrainingPreviews>();
export const requestedTrainingPreviews = new WeakSet<GameState>();

export function getTrainingPreviews(state: GameState): TrainingPreviews {
  requestedTrainingPreviews.add(state);
  const cached = trainingPreviews.get(state);
  if (cached) return cached;
  const previews = {
    instructor: previewCourses(state, "instructor"),
    technician: isSISTechnicianCourseUnlocked(state.upgrades) ? previewCourses(state, "technician") : undefined,
  };
  trainingPreviews.set(state, previews);
  return previews;
}
