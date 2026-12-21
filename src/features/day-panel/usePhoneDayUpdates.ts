import { useEffect, useMemo, useRef, useState } from "react";
import { describeAchievementGoal, describeAchievementKey } from "../../content/achievements";
import { GAME_CONFIG } from "../../game/config";
import { getSendingEmails } from "../../game/runtimeIndexes";
import type { GameState } from "../../game/types";
import { diffFeedback, takeFeedbackSnapshot, type FeedbackSnapshot } from "../feedback/feedbackEvents";
import { DAY_NOTIFICATION_VISIBILITY_MS, type DayNotification } from "./dayNotifications";

interface Snapshot {
  achievements: GameState["achievements"];
  feedback: FeedbackSnapshot;
}

// These announcements have no timestamp in the save. Remember only changes
// since entering mobile mode, with the same game clock as the rest of the day.
export function usePhoneDayUpdates(phone: boolean, state: GameState, getNow: () => number) {
  const { achievements, school, player, statistics } = state;
  const previous = useRef<Snapshot | null>(null);
  const [updates, setUpdates] = useState<(DayNotification & { expiresAt: number })[]>([]);

  useEffect(() => {
    if (!phone) {
      previous.current = null;
      return;
    }
    const before = previous.current;
    const feedback = takeFeedbackSnapshot({ school, player, statistics });
    previous.current = { achievements, feedback };
    if (!before) {
      setUpdates(current => current.length ? [] : current);
      return;
    }

    const unlocked = achievements === before.achievements
      ? [] : achievements.filter(key => !before.achievements.includes(key));
    const changes = diffFeedback(before.feedback, feedback);
    if (!unlocked.length && !changes.length) return;

    const timestamp = getNow();
    const timing = { timestamp, expiresAt: timestamp + DAY_NOTIFICATION_VISIBILITY_MS };
    const added: typeof updates = unlocked.map(key => ({
      ...timing, id: `achievement-${key}`, kind: "achievement", phase: "positive", tone: "good",
      eyebrow: key.includes(":") ? "Traguardo sbloccato" : "Traguardo segreto svelato",
      title: describeAchievementKey(key), detail: describeAchievementGoal(key),
    }));
    for (const change of changes) {
      added.push({
        ...timing, id: `feedback-${change.kind}`, kind: "feedback", phase: "positive", tone: "good",
        eyebrow: change.detail ?? "Scrittura", title: change.text, detail: "",
      });
    }
    // One card per counter, even when several phrases are completed in a row.
    setUpdates(current => [
      ...current.filter(item => item.expiresAt > timestamp && !added.some(next => next.id === item.id)),
      ...added,
    ]);
  }, [phone, achievements, school, player, statistics, getNow]);

  // A single, live outbox status, even when automatic sending is active.
  const sending = phone ? getSendingEmails(state.emails) : undefined;
  return useMemo((): DayNotification[] | undefined => {
    if (!sending) return undefined;
    if (!sending.length) return updates;
    const first = sending[0];
    return [...updates, {
      id: "sending", kind: "sending", phase: "neutral", title: "Invio in corso…",
      detail: sending.length > 1 ? `${sending.length} email in uscita` : "",
      timestamp: first.sendCompletesAt === undefined ? first.createdAt : first.sendCompletesAt - GAME_CONFIG.sendDelayMs,
    }];
  }, [sending, updates]);
}
