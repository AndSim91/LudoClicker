import {
  getActiveCampaignEmails,
  getNextPendingEmailOutcomeDeadline,
  getNextRunningEventDeadline,
  getNextScheduledTrialDeadline,
  getNextSendingEmailDeadline,
  getNextTrainingDeadline,
} from "./runtimeIndexes";
import type { GameState } from "./types";
import { GAME_CONFIG } from "./config";
import { getNextRealtimeEventCooldownDeadline } from "./eventCooldowns";
import { hasActionableAutomaticEvents } from "./eventAutomationFlow";
import {
  hasActiveInstructorAthleticPreparation,
  isAutomaticTeachingKnownIdle,
} from "./automationFlow";
import { isSummerBreak } from "./calendar";
import { canStartInternalCourse } from "./internalInstructorCourses";
import { hasReadySISBooking } from "./teacherTrainingFlow";
import {
  getEquipmentAutomaticRepairTarget,
  getEquipmentAutomaticRepairUnitCost,
} from "./equipment";
import { gameDelayToWallDelay } from "./gameClock";
import { hasGadgetRuntimeWork } from "./gadgetEconomy";

export const AUTOMATION_HEARTBEAT_MS = GAME_CONFIG.gameTickMs;
const MAX_TIMEOUT_MS = 2_147_000_000;

/**
 * Game ms covered by one tick. The display mode sets how often the game updates
 * in real time (cadenceMs); at 2×–5× each update covers that many times as
 * much game time, so the UI keeps the same rhythm and everything simply moves
 * faster. Capped at the heartbeat: automation counts at most one second per step,
 * so at high speeds the game ticks more often instead.
 */
export function getGameStepMs(cadenceMs: number, gameSpeed: number): number {
  return Math.min(AUTOMATION_HEARTBEAT_MS, cadenceMs * Math.max(1, gameSpeed));
}

function earlier(current: number, candidate: number | undefined): number {
  return candidate === undefined || !Number.isFinite(candidate)
    ? current
    : Math.min(current, candidate);
}

export function needsAutomationHeartbeat(state: GameState): boolean {
  if (state.tournaments.reptile.activeEdition) return true;
  const hasWritingCampaign = getActiveCampaignEmails(state.emails)
    .some((email) => email.status === "writing");
  const instructorPreparationActive = hasActiveInstructorAthleticPreparation(state);

  return state.collaborators.some((collaborator) => {
    switch (collaborator.assignment) {
      case "writing":
        return hasWritingCampaign || state.unlocks.social;
      case "equipment":
        {
          const target = getEquipmentAutomaticRepairTarget(state.equipment);
          return target !== undefined &&
            state.school.euros >= getEquipmentAutomaticRepairUnitCost(target);
        }
      case "instructor":
        return instructorPreparationActive;
      case "gadget":
        return hasGadgetRuntimeWork(state);
      case "events":
        // Gli eventi sono discreti: il planner li riattiva sulle dipendenze o
        // alla scadenza del cooldown, senza un controllo ogni secondo.
        return false;
      default:
        return false;
    }
  });
}

export function getNextGameDeadline(state: GameState): number {
  let nextDeadline = Number.isFinite(state.school.nextFeeAt)
    ? state.school.nextFeeAt
    : Infinity;

  if (state.school.activeMembers > 0) {
    nextDeadline = earlier(nextDeadline, state.narrative.nextEventAt);
  }
  nextDeadline = earlier(
    nextDeadline,
    getNextSendingEmailDeadline(state.emails),
  );
  nextDeadline = earlier(
    nextDeadline,
    getNextPendingEmailOutcomeDeadline(state.pendingEmailOutcomes),
  );
  nextDeadline = earlier(
    nextDeadline,
    getNextScheduledTrialDeadline(state.scheduledTrials),
  );
  nextDeadline = earlier(
    nextDeadline,
    getNextRunningEventDeadline(state.acquisitionEvents),
  );
  nextDeadline = earlier(
    nextDeadline,
    getNextTrainingDeadline(state.contacts),
  );
  nextDeadline = earlier(
    nextDeadline,
    getNextTrainingDeadline(state.collaborators),
  );
  if (
    !state.shortGoal.isActive &&
    state.school.euros < GAME_CONFIG.shortGoalActivationBalance &&
    state.shortGoal.reactivationStartedAt !== undefined
  ) {
    nextDeadline = earlier(
      nextDeadline,
      state.shortGoal.reactivationStartedAt + GAME_CONFIG.shortGoalReactivationDelayMs,
    );
  }

  return nextDeadline;
}

export function getNextGameTickAt(
  state: GameState,
  now: number,
  allowAutomaticEventStarts = true,
  minStepMs: number = GAME_CONFIG.minTickStepMs,
): number {
  let nextDeadline = getNextGameDeadline(state);
  if (state.tournaments.reptile.activeEdition) {
    nextDeadline = earlier(nextDeadline, state.automation.lastProcessedAt + AUTOMATION_HEARTBEAT_MS);
  }
  const hasEventAutomation = state.collaborators.some(
    (collaborator) => collaborator.assignment === "events",
  );
  if (hasEventAutomation && allowAutomaticEventStarts) {
    nextDeadline = hasActionableAutomaticEvents(state, now)
      ? earlier(nextDeadline, now)
      : earlier(nextDeadline, getNextRealtimeEventCooldownDeadline(state, now));
  }
  const hasInstructorAutomation = state.collaborators.some(
    (collaborator) => collaborator.assignment === "instructor",
  );
  if (
    hasInstructorAutomation &&
    state.automation.autoTeachingEnabled &&
    state.unlocks.forms &&
    ((!isSummerBreak(state.school.currentMonth) && !isAutomaticTeachingKnownIdle(state)) ||
      canStartInternalCourse(state) || hasReadySISBooking(state))
  ) {
    nextDeadline = earlier(nextDeadline, now);
  }
  const heartbeatAt = needsAutomationHeartbeat(state)
    ? state.automation.lastProcessedAt + AUTOMATION_HEARTBEAT_MS
    : Infinity;
  return Math.max(
    state.automation.lastProcessedAt + minStepMs,
    Math.min(nextDeadline, heartbeatAt),
  );
}

export function hasQueuedGameWorkAt(state: GameState, now: number): boolean {
  return state.automation.lastProcessedAt < now || getNextGameDeadline(state) <= now;
}

export function getNextGameTickDelay(
  state: GameState,
  now: number,
  gameSpeed = 1,
  minStepMs: number = GAME_CONFIG.minTickStepMs,
): number {
  const requestedDelay = Math.max(0, getNextGameTickAt(state, now, true, minStepMs) - now);
  return Math.min(
    MAX_TIMEOUT_MS,
    gameDelayToWallDelay(requestedDelay, gameSpeed),
  );
}
