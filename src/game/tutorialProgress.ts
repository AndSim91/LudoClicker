import { createInitialEmailMission } from "../content/shortGoals";
import type { TutorialSceneId } from "../content/tutorialScenes";
import type { GameState } from "./types";

/** Tappa 2 (10/10/2026): after the Consiglio delle Onde, M.A.K.I. arrives and points at the Accademico. */
export const ACADEMY_GOAL_TUTORIAL_SCENE_ID = "academy-goal" as const;
export const SECRET_LEGENDARY_TUTORIAL_SCENE_ID = "first-secret-legendary" as const;

/** The Accademico tappa is open: its scene is done, or this is a school founded later. */
export function isAcademyTappaOpen(state: Pick<GameState, "network" | "tutorial">): boolean {
  return state.network.schoolCount > 0 ||
    state.tutorial.completedSceneIds.includes(ACADEMY_GOAL_TUTORIAL_SCENE_ID) ||
    state.tutorial.skippedSceneIds.includes(ACADEMY_GOAL_TUTORIAL_SCENE_ID);
}

export const FIRST_EVENT_TUTORIAL_SCENE_ID = "first-event" as const;

// Completed events leave `acquisitionEvents` (moved to the history archive in
// save v82), so the archive count is the lasting proof. The first flyering run
// while the Events tutorial is pending is always the tutorial one.
export function hasCompletedTutorialSparring(state: GameState): boolean {
  return (state.historyArchive.completedEventsByDefinition["park-sparring"] ?? 0) > 0;
}

export function isTutorialScenePending(state: GameState, sceneId: string): boolean {
  return !state.tutorial.completedSceneIds.includes(sceneId) &&
    !state.tutorial.skippedSceneIds.includes(sceneId);
}

export function isTutorialSceneFinished(state: GameState, sceneId: string): boolean {
  return state.tutorial.completedSceneIds.includes(sceneId) ||
    state.tutorial.skippedSceneIds.includes(sceneId);
}

export function triggerTutorialScene(
  state: GameState,
  sceneId: TutorialSceneId,
): GameState {
  if (
    isTutorialSceneFinished(state, sceneId) ||
    state.tutorial.triggeredSceneIds?.includes(sceneId)
  ) return state;

  return {
    ...state,
    tutorial: {
      ...state.tutorial,
      triggeredSceneIds: [...(state.tutorial.triggeredSceneIds ?? []), sceneId],
    },
  };
}

export function finishTutorialScene(
  state: GameState,
  sceneId: string,
  skipped: boolean,
): GameState {
  const targetKey = skipped ? "skippedSceneIds" : "completedSceneIds";
  if (state.tutorial[targetKey].includes(sceneId)) return state;

  const startsInitialEmailMission =
    sceneId === "first-invitation" &&
    state.shortGoal.definitionId === "send-emails" &&
    state.shortGoal.completedCount === 0;
  const emailsCommittedBeforeMission = state.statistics.emailsSent +
    state.emails.filter((email) =>
      email.status === "readyToSend" || email.status === "sending",
    ).length;
  // La prima email del tutorial conta nella missione: la baseline è una
  // in meno rispetto alle email già impegnate, così l'invito appena
  // spedito fa 1/3 e non 0/3.
  const initialEmailMissionBaseline = Math.max(0, emailsCommittedBeforeMission - 1);
  const releasesTutorialEmails = sceneId === FIRST_EVENT_TUTORIAL_SCENE_ID;
  const tutorialFinishedAt = state.automation.lastProcessedAt;
  const completedSceneIds = skipped
    ? state.tutorial.completedSceneIds
    : [...state.tutorial.completedSceneIds, sceneId];
  const skippedSceneIds = skipped
    ? [...state.tutorial.skippedSceneIds, sceneId]
    : state.tutorial.skippedSceneIds;

  return {
    ...state,
    tutorial: {
      ...state.tutorial,
      completedSceneIds,
      skippedSceneIds,
      ...(sceneId === SECRET_LEGENDARY_TUTORIAL_SCENE_ID && { secretLegendaryTrial: undefined }),
      triggeredSceneIds: state.tutorial.triggeredSceneIds?.filter(
        (triggeredSceneId) => triggeredSceneId !== sceneId,
      ),
    },
    shortGoal: startsInitialEmailMission
      ? createInitialEmailMission(
          initialEmailMissionBaseline,
          state.automation.lastProcessedAt,
        )
      : state.shortGoal,
    pendingEmailOutcomes: releasesTutorialEmails
      ? state.pendingEmailOutcomes.map((outcome) => {
          if (!outcome.waitForTutorialEvent) return outcome;
          const sentAt = state.emails.find((email) => email.id === outcome.emailId)?.sentAt ??
            tutorialFinishedAt;
          const originalResponseDelay = Math.max(1, outcome.resolvesAt - sentAt);
          // The reserved first booking keeps its tag: its trial is the one
          // «first-trial» points at in La mia giornata.
          return {
            ...outcome,
            resolvesAt: tutorialFinishedAt + originalResponseDelay,
            waitForTutorialEvent: undefined,
          };
        })
      : state.pendingEmailOutcomes,
  };
}
