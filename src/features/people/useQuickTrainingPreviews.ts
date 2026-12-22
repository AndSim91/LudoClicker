import { getTrainingPreviews } from "../../game/trainingPreviews";
import { useGameSelector } from "../../game/GameStateContext";
import type { GameState } from "../../game/types";

export type { QuickTrainingMax, QuickTrainingPlan } from "../../game/trainingPreviews";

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

export function useQuickTrainingPreviews(override: GameState | undefined, enabled: boolean) {
  const state = useGameSelector(selectState, override, sameCourseInputs);
  return enabled ? getTrainingPreviews(state) : undefined;
}
