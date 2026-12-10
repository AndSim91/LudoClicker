import { describe, expect, it } from "vitest";
import { setContactEmailPriority } from "./contactEmailPriority";
import { getNextEmailContact, startNextCampaign } from "./emailFlow";
import { createInitialState } from "./engine";

describe("Contact email priority", () => {
  it("puts the chosen contact first for the next email", () => {
    const initial = createInitialState(1_000);
    // Il primo contatto è già in scrittura: la coda parte dal secondo.
    const [, first, second] = initial.contacts;
    expect(first.status).toBe("available");
    expect(second.status).toBe("available");

    const prioritized = setContactEmailPriority(initial, second.id);
    expect(getNextEmailContact(prioritized).id).toBe(second.id);
    expect(prioritized.contacts.filter((contact) => contact.prioritizedForEmail))
      .toHaveLength(1);

    // La priorità si consuma quando parte la sua email: qui la bozza in corso
    // è già stata spedita, quindi la prossima campagna parte da lui.
    const started = startNextCampaign({ ...prioritized, emails: [] }, 2_000);
    expect(started.contacts.find((contact) => contact.id === second.id))
      .toMatchObject({ status: "writing", prioritizedForEmail: false });
  });

  it("ignores contacts that are not waiting for an email", () => {
    const initial = createInitialState(1_000);
    const enrolled = { ...initial.contacts[1], status: "enrolled" as const };
    const state = { ...initial, contacts: [initial.contacts[0], enrolled, ...initial.contacts.slice(2)] };

    expect(setContactEmailPriority(state, enrolled.id)).toBe(state);
  });

  it("keeps only one prioritized contact at a time", () => {
    const initial = createInitialState(1_000);
    const [, first, second] = initial.contacts;
    const once = setContactEmailPriority(initial, first.id);
    const twice = setContactEmailPriority(once, second.id);

    expect(twice.contacts.filter((contact) => contact.prioritizedForEmail).map((contact) => contact.id))
      .toEqual([second.id]);
  });
});
