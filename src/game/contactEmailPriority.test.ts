import { describe, expect, it } from "vitest";
import { getEmailQueue, setContactEmailPriority } from "./contactEmailPriority";
import { getNextEmailContact } from "./emailFlow";
import { createInitialState } from "./engine";
import { exportGame, importGame } from "./save";
import { selectActiveEmail } from "./selectors";
import type { GameState } from "./types";
import { writeCharacters } from "./writingFlow";

function queueIds(state: GameState) {
  return getEmailQueue(state).map((contact) => contact.id);
}

describe("Contact email priority", () => {
  it("moves each choice to the front without duplicating it or changing the draft", () => {
    const initial = createInitialState(1_000);
    const [draft, a, b, c, d] = initial.contacts;
    const once = setContactEmailPriority(initial, c.id);
    const twice = setContactEmailPriority(once, d.id);
    expect(queueIds(twice)).toEqual([d.id, c.id, a.id, b.id]);
    const again = setContactEmailPriority(twice, c.id);
    expect(queueIds(again)).toEqual([c.id, d.id, a.id, b.id]);
    expect(getNextEmailContact(again)?.id).toBe(c.id);
    expect(selectActiveEmail(again)).toBe(selectActiveEmail(initial));
    expect(setContactEmailPriority(again, draft.id)).toBe(again);
  });

  it("takes only the next recipient out when the draft is sent, even during overlapping sends", () => {
    const initial = createInitialState(1_000);
    initial.automation.autoSendEmails = true;
    const [draft, a, b, c, d] = initial.contacts;
    const queued = setContactEmailPriority(setContactEmailPriority(initial, c.id), d.id);
    const sent = writeCharacters(queued, 100_000, 2_000, "automation");
    expect(selectActiveEmail(sent)?.contactId).toBe(d.id);
    expect(queueIds(sent)).toEqual([c.id, a.id, b.id]);
    expect(setContactEmailPriority(sent, draft.id)).toBe(sent);
    expect(setContactEmailPriority(sent, d.id)).toBe(sent);

    const reordered = setContactEmailPriority(sent, b.id);
    expect(queueIds(reordered)).toEqual([b.id, c.id, a.id]);
    const second = writeCharacters(reordered, 100_000, 2_100, "automation");
    expect(selectActiveEmail(second)?.contactId).toBe(b.id);
    const third = writeCharacters(second, 100_000, 2_200, "automation");
    expect(selectActiveEmail(third)?.contactId).toBe(c.id);
    expect(queueIds(third)).toEqual([a.id]);
  });

  it("ignores contacts that are not waiting for an email", () => {
    const initial = createInitialState(1_000);
    const enrolled = { ...initial.contacts[1], status: "enrolled" as const };
    const state = { ...initial, contacts: [initial.contacts[0], enrolled, ...initial.contacts.slice(2)] };

    expect(setContactEmailPriority(state, enrolled.id)).toBe(state);
  });

  it("keeps manual choices ahead of automatic priority across saves, including legacy choices", () => {
    const initial = createInitialState(1_000);
    const [, a, b, c, d] = initial.contacts;
    c.rarity = "ultra-rare";
    expect(queueIds(initial)).toEqual([c.id, a.id, b.id, d.id]);
    expect(getNextEmailContact(initial)?.id).toBe(c.id);
    d.prioritizedForEmail = true;
    const queued = setContactEmailPriority(initial, b.id);
    const restored = importGame(exportGame(queued))!;
    expect(queueIds(restored)).toEqual([b.id, d.id, c.id, a.id]);
    expect(getNextEmailContact(restored)?.id).toBe(b.id);
  });
});
