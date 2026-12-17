import { describe, expect, it } from "vitest";
import { SECRET_ACHIEVEMENTS } from "../content/achievements";
import { addAdminMembers } from "./adminFlow";
import { GAME_CONFIG } from "./config";
import { createInitialState, gameReducer } from "./engine";
import {
  compactGameHistory,
  getAverageWritingSeconds,
  getCurrentSchoolContactCount,
  getSourceSummaries,
} from "./historyArchive";
import { migrate } from "./saveMigrations";
import type {
  AcquisitionEvent,
  CampaignEmail,
  Contact,
  ScheduledTrial,
} from "./types";

function createTerminalHistory(count: number, now: number) {
  const contacts: Contact[] = [];
  const emails: CampaignEmail[] = [];
  const trials: ScheduledTrial[] = [];
  const events: AcquisitionEvent[] = [];
  for (let index = 0; index < count; index += 1) {
    const contactId = `archived-contact-${index}`;
    contacts.push({
      id: contactId,
      firstName: "Archivio",
      lastName: `${index}`,
      email: `archivio-${index}@example.invalid`,
      source: "event",
      acquiredAt: now + index,
      status: "lost",
      rarity: "common",
      forms: [],
    });
    emails.push({
      id: `archived-email-${index}`,
      contactId,
      templateId: "archive-test",
      subject: "Test",
      body: "Test",
      revealedCharacters: 4,
      createdAt: now + index,
      sentAt: now + index + 2_000,
      presentationLevel: 0,
      status: "lost",
    });
    trials.push({
      id: `archived-trial-${index}`,
      contactId,
      startsAt: now + index,
      resolvesAt: now + index + 1_000,
      resultSeed: index,
      status: "completed",
    });
    events.push({
      id: `archived-event-${index}`,
      definitionId: "themed-event",
      title: "Evento",
      location: "Genova",
      startedAt: now + index,
      resolvesAt: now + index + 1_000,
      cost: 0,
      peopleMet: 1,
      demonstrationsGiven: 1,
      contactReward: 1,
      membersUsed: 0,
      equipmentUsed: 0,
      wearAdded: 0,
      status: "completed",
    });
  }
  return { contacts, emails, trials, events };
}

describe("history compaction thresholds", () => {
  it("does not rebuild a large roster containing only active members", () => {
    const active = addAdminMembers(createInitialState(1_000, "Manager"), 2_000);

    expect(compactGameHistory(active)).toBe(active);
  });

  it("archives terminal contacts as soon as no retained record references them", () => {
    const initial = createInitialState(1_000, "", false);
    const terminalContacts: Contact[] = ["lost", "departed"].map((status, index) => ({
      ...initial.contacts[index],
      id: `terminal-${index}`,
      status: status as Contact["status"],
    }));
    const state = {
      ...initial,
      contacts: [...initial.contacts.slice(2), ...terminalContacts],
    };

    const compacted = compactGameHistory(state);

    expect(compacted.contacts).toEqual(initial.contacts.slice(2));
    expect(compacted.historyArchive.contactsBySource.tutorial.total).toBe(2);
    expect(compactGameHistory(compacted)).toBe(compacted);
  });
});

describe("bounded game history", () => {
  it("compacts terminal records atomically while preserving reports", () => {
    const now = 1_000;
    const base = createInitialState(now, "", false);
    const history = createTerminalHistory(800, now);
    const activeContact: Contact = {
      ...history.contacts[0],
      id: "active-contact",
      email: "active@example.invalid",
      status: "available",
    };
    const state = {
      ...base,
      contacts: [...history.contacts, activeContact],
      emails: history.emails,
      scheduledTrials: history.trials,
      acquisitionEvents: history.events,
    };

    const compacted = compactGameHistory(state);
    const compactedAgain = compactGameHistory(compacted);

    expect(compactedAgain).toBe(compacted);
    expect(compacted.contacts).toContain(activeContact);
    expect(compacted.emails).toEqual(history.emails.slice(-75));
    expect(compacted.scheduledTrials).toHaveLength(500);
    expect(compacted.acquisitionEvents).toHaveLength(0);
    expect(compacted.historyArchive.emails.count).toBe(725);
    expect(compacted.historyArchive.completedTrials).toBe(300);
    expect(compacted.historyArchive.completedEventsByDefinition["themed-event"]).toBe(800);
    expect(getAverageWritingSeconds(
      compacted.emails,
      compacted.historyArchive.emails,
    )).toBe(2);
    expect(getSourceSummaries(
      compacted.contacts,
      compacted.historyArchive.contactsBySource,
    ).event.total).toBe(801);
    expect(getCurrentSchoolContactCount(compacted)).toBe(801);
    const retainedContactIds = new Set(compacted.contacts.map((contact) => contact.id));
    expect(compacted.emails.every((email) => retainedContactIds.has(email.contactId))).toBe(true);
    expect(
      SECRET_ACHIEVEMENTS.find((item) => item.id === "no-recognizable-reference")?.condition(compacted),
    ).toBe(true);
  });

  it("retains drafts, deliveries, pending replies and scheduled trials beyond the recent page", () => {
    const base = createInitialState(1_000, "Manager", false);
    const history = createTerminalHistory(85, 1_000);
    const active = (["writing", "readyToSend", "sending", "sent", "trialBooked"] as const)
      .map((status, index) => ({ ...history.emails[index], status }));
    const state = {
      ...base,
      contacts: history.contacts,
      emails: [...active, ...history.emails.slice(active.length)],
      scheduledTrials: [{ ...history.trials[4], status: "scheduled" as const }],
      pendingEmailOutcomes: [{
        id: "waiting", emailId: active[3].id, contactId: active[3].contactId,
        resolvesAt: 100_000, result: "lost" as const,
      }],
    };

    const compacted = compactGameHistory(state);
    expect(compacted.emails).toEqual([...active, ...history.emails.slice(-75)]);
    expect(compacted.pendingEmailOutcomes).toBe(state.pendingEmailOutcomes);
    expect(compacted.historyArchive.emails.count).toBe(5);
    expect(compacted.contacts.slice(0, 5)).toEqual(history.contacts.slice(0, 5));

    const completed = compactGameHistory({ ...compacted, scheduledTrials: [history.trials[4]] });
    expect(completed.historyArchive.emails.count).toBe(6);
    expect(completed.emails).not.toContain(active[4]);
  });

  it("migrates version 35 and compacts it once", () => {
    const now = 1_000;
    const base = createInitialState(now, "", false);
    const history = createTerminalHistory(800, now);
    const legacy: Record<string, unknown> = {
      ...base,
      version: 35,
      contacts: history.contacts,
      emails: history.emails,
      scheduledTrials: history.trials,
      acquisitionEvents: history.events,
    };
    delete legacy.historyArchive;

    const migrated = migrate(legacy) as ReturnType<typeof createInitialState>;

    expect(migrated.version).toBe(GAME_CONFIG.version);
    expect(migrated.emails).toHaveLength(GAME_CONFIG.recentEmailsLimit);
    expect(migrated.historyArchive.emails.count).toBe(800 - GAME_CONFIG.recentEmailsLimit);
    expect(migrate(migrated)).toStrictEqual(migrated);
  });

  it("compacts imported runtime state before it enters the game loop", () => {
    const now = 1_000;
    const base = createInitialState(now, "", false);
    const history = createTerminalHistory(800, now);
    const replacement = {
      ...base,
      contacts: history.contacts,
      emails: history.emails,
      scheduledTrials: history.trials,
      acquisitionEvents: history.events,
    };

    const replaced = gameReducer(base, { type: "REPLACE_STATE", state: replacement });

    expect(replaced.emails).toHaveLength(GAME_CONFIG.recentEmailsLimit);
    expect(replaced.scheduledTrials).toHaveLength(500);
    expect(replaced.acquisitionEvents).toHaveLength(0);
  });
});
