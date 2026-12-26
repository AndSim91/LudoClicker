import { describe, expect, it } from "vitest";
import { NARRATIVE_EVENTS } from "../content/narrativeEvents";
import { GAME_CONFIG } from "./config";
import { getRaccoonMultiplier, pickNarrativeEvent } from "./gymRaccoon";
import { createInitialState } from "./initialState";
import { getCurrentSchoolContactCount, poolExcessAvailableContacts } from "./historyArchive";
import { processNarrativeEvent } from "./narrativeFlow";
import { isValidGameState } from "./saveValidation";
import { selectContactsAwaitingEmail } from "./selectors";
import type { GameState } from "./types";

const raccoon = NARRATIVE_EVENTS.find(event => event.id === "gym-raccoon")!;
const others = NARRATIVE_EVENTS.filter(event => !event.scripted && event !== raccoon);

function visit(previousVisits: number, state = createInitialState(1_000)) {
  const before: GameState = {
    ...state,
    network: { ...state.network, schoolCount: 3, raccoonVisits: previousVisits },
    school: { ...state.school, activeMembers: 100 },
    equipment: { ...state.equipment, totalSwords: 10, availableSwords: 10, wear: 50 },
    contacts: state.contacts.map((contact, index) => index === 0 ? {
      ...contact, training: { formId: "form-1", startedAt: 1_000, completesAt: 20_000, status: "running" },
    } : contact),
    legendaryCollaborators: { ...state.legendaryCollaborators, enrolledProfileIds: ["andrea-simonazzi"] },
    narrative: { ...state.narrative, nextEventAt: 2_000 },
  };
  for (let randomSeed = 0; randomSeed < 200; randomSeed++) {
    const result = processNarrativeEvent({ ...before, randomSeed }, 2_000, 1);
    if (result.narrative.history.at(-1)?.definitionId === raccoon.id) {
      return { before, result, effects: result.narrative.history.at(-1)!.effects! };
    }
  }
  throw new Error("Legend non è stato sorteggiato");
}

describe("Un procione in palestra", () => {
  it("parte da 1 e 2 e prosegue dalla visita salvata", () => {
    expect(getRaccoonMultiplier()).toBe(1);
    expect(Array.from({ length: 10 }, (_, n) => getRaccoonMultiplier(n)))
      .toEqual([1, 2, 3, 5, 8, 13, 21, 34, 55, 89]);
    expect(getRaccoonMultiplier(14)).toBe(987);
    expect(getRaccoonMultiplier(19)).toBe(10_946);
  });

  it.each([2, 9, 13])("toglie esattamente il 25%% della probabilità con %i eventi", size => {
    const eligible = others.slice(0, size - 1);
    eligible.splice(Math.floor(size / 2), 0, raccoon);
    // Un quarto dell'intervallo originario si divide in parti uguali fra gli altri.
    const slots = 4 * (size - 1);
    const counts = new Map<string, number>();
    for (let i = 0; i < slots * size; i++) {
      const { id } = pickNarrativeEvent(eligible, (i + 0.5) / (slots * size));
      counts.set(id, (counts.get(id) ?? 0) + 1);
    }
    for (const event of eligible) {
      expect(counts.get(event.id)).toBe(event === raccoon ? slots * 0.75 : slots + 1);
    }
  });

  it("conserva il sorteggio originale se Legend non può uscire", () => {
    others.forEach((event, index) => {
      expect(pickNarrativeEvent(others, (index + 0.9) / others.length)).toBe(event);
    });
  });

  it("limita solo usura e corsi dal superamento del 100%", () => {
    expect(visit(9).effects).toMatchObject({ wearPercent: -89, courseBoostPercent: 89 });
    expect(visit(10).effects).toMatchObject({ contacts: 144, euros: 1_440, wearPercent: -100, courseBoostPercent: 100 });
    const { before, result, effects } = visit(15);
    expect(result.network.raccoonVisits).toBe(16);
    expect(effects).toMatchObject({
      contacts: 1_597, euros: 15_970, wearPercent: -100, wear: -1_000, courseBoostPercent: 100,
    });
    expect(result.equipment.wear).toBe(0);
    expect(result.contacts[0].training).toMatchObject({ completesAt: 2_000, examWaived: true });
    expect(result.school.euros - before.school.euros).toBeCloseTo(15_970);
    expect(selectContactsAwaitingEmail(result) - selectContactsAwaitingEmail(before)).toBe(1_597);
  });

  it("alla 30ª visita conta tutti i contatti senza creare un milione di schede", () => {
    const { before, result, effects } = visit(29);
    const after = poolExcessAvailableContacts(result);
    expect(effects.contacts).toBe(1_346_269);
    expect(after.statistics.contactsAcquired - before.statistics.contactsAcquired).toBe(1_346_269);
    expect(selectContactsAwaitingEmail(after) - selectContactsAwaitingEmail(before)).toBe(1_346_269);
    const profiles = result.contacts.flatMap(contact => contact.specialProfileId ?? []);
    expect(new Set(profiles).size).toBe(profiles.length);
    expect(result.contacts.length).toBeLessThanOrEqual(
      before.contacts.length + GAME_CONFIG.materialAvailableContactsLimit + profiles.length + 1,
    );
    expect(after.availableContactPool?.map(group => group.rarity).sort()).toEqual(["common", "rare", "ultra-rare"]);
    expect(isValidGameState(after)).toBe(true);
  });

  it("mantiene leggibile il salvataggio anche al limite degli interi esatti", () => {
    const initial = createInitialState(1_000);
    const { result } = visit(80, {
      ...initial,
      statistics: { ...initial.statistics, contactsAcquired: Number.MAX_SAFE_INTEGER },
      availableContactPool: [{ source: "collaborator", rarity: "common", count: Number.MAX_SAFE_INTEGER - 1_000 }],
    });
    const after = poolExcessAvailableContacts(result);
    expect(getCurrentSchoolContactCount(after)).toBe(Number.MAX_SAFE_INTEGER);
    expect(new Set(after.contacts.map(contact => contact.id)).size).toBe(after.contacts.length);
    expect(isValidGameState(after)).toBe(true);
  });
});
