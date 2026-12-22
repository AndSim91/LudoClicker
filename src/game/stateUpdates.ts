import {
  COLLABORATOR_MASTERY_XP_PER_SECOND,
  createInitialCollaboratorMastery,
  getCollaboratorMasteryRoleLabel,
  getCollaboratorMasteryDefinition,
  getCollaboratorMasteryLevel,
} from "../content/mastery";
import { getUpgradeEffectTotal } from "../content/upgrades";
import { advanceMastery } from "./sectorMastery";
import { addInboxMessage } from "./messages";
import { makeGameId } from "./ids";
import type {
  GameState,
  InboxMessage,
} from "./types";

/** A.N.D.E.R., the school AI, signs every notice, digest and milestone (Fase 8). */
export const NOTICE_SENDER = "A.N.D.E.R.";

export function addMessage(
  state: GameState,
  now: number,
  subject: string,
  preview: string,
  tone: InboxMessage["tone"] = "positive",
  category: NonNullable<InboxMessage["category"]> = "focused",
  threadKey?: InboxMessage["threadKey"],
): GameState {
  const message: InboxMessage = {
    id: makeGameId("message", now, state.messages.length),
    sender: NOTICE_SENDER,
    subject,
    preview,
    receivedAt: now,
    tone,
    unread: true,
    category,
    threadKey,
  };
  return { ...state, messages: addInboxMessage(state.messages, message) };
}

export function addAssignedCollaboratorMasteryExperience(
  state: GameState,
  elapsedMs: number,
  now: number,
): GameState {
  const seconds = elapsedMs / 1_000;
  if (!Number.isFinite(seconds) || seconds <= 0) return state;
  const baseRate = COLLABORATOR_MASTERY_XP_PER_SECOND *
    (1 + getUpgradeEffectTotal(state.upgrades, "masteryExperienceMultiplier"));
  if (!Number.isFinite(baseRate) || baseRate <= 0) return state;

  const leveledUp: Array<{
    displayName: string;
    role: NonNullable<GameState["collaborators"][number]["assignment"]>;
    levelName: string;
    multiplier: number;
  }> = [];
  const nextState: GameState = {
    ...state,
    collaborators: state.collaborators.map((collaborator) => {
      const role = collaborator.assignment;
      if (!role) return collaborator;
      const mastery = collaborator.mastery ?? createInitialCollaboratorMastery();
      const currentXp = Math.max(0, mastery[role] ?? 0);
      const nextXp = advanceMastery(state, role, currentXp, seconds, baseRate);
      if (getCollaboratorMasteryLevel(nextXp) > getCollaboratorMasteryLevel(currentXp)) {
        const definition = getCollaboratorMasteryDefinition(nextXp);
        leveledUp.push({
          displayName: collaborator.displayName,
          role,
          levelName: definition.name,
          multiplier: definition.multiplier,
        });
      }
      return {
        ...collaborator,
        mastery: { ...mastery, [role]: nextXp },
      };
    }),
  };

  return leveledUp.reduce(
    (currentState, collaborator) => addMessage(
      currentState,
      now,
      `${collaborator.displayName}, ${collaborator.levelName} in ${getCollaboratorMasteryRoleLabel(collaborator.role, currentState.unlocks.social)}`,
      `Il settore va il ${Math.round(collaborator.multiplier * 100)}% più spedito, e qualcuno comincia a chiedere consigli.`,
      "positive",
      "other",
      "collaborators",
    ),
    nextState,
  );
}
