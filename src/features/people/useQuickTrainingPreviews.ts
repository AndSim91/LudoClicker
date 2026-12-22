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

const NO_MAX: QuickTrainingMax = { started: 0, cost: 0 };

export interface QuickTrainingPreviews {
  enabled: boolean;
  technicianEnabled: boolean;
  instructor?: QuickTrainingPreview;
  technician?: QuickTrainingPreview;
  /** «Max» di ogni pulsante: quanti corsi partirebbero adesso, con i Fondi veri, e quanto costano. */
  instructorMax: QuickTrainingMax;
  technicianMax: QuickTrainingMax;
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

function previewMax(state: GameState, kind: QuickTrainingKind): QuickTrainingMax {
  // Conserva solo il riepilogo, senza tenere in memoria la partita simulata.
  const { started, cost } = startAllQuickTeacherTrainings(state, kind, state.lastSavedAt);
  return { started, cost };
}

export function useQuickTrainingPreviews(override: GameState | undefined, enabled: boolean, officeOpen: boolean): QuickTrainingPreviews {
  const state = useGameSelector(selectState, override, sameCourseInputs);
  return useMemo(() => {
    const technicianEnabled = enabled && isSISTechnicianCourseUnlocked(state.upgrades);
    return {
      enabled,
      technicianEnabled,
      instructor: enabled && officeOpen ? previewQuickTeacherTraining(state, "instructor", state.lastSavedAt) : undefined,
      technician: technicianEnabled && officeOpen ? previewQuickTeacherTraining(state, "technician", state.lastSavedAt) : undefined,
      instructorMax: enabled ? previewMax(state, "instructor") : NO_MAX,
      technicianMax: technicianEnabled ? previewMax(state, "technician") : NO_MAX,
    };
  }, [state, enabled, officeOpen]);
}
