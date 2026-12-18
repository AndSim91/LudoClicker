import { describe, expect, it } from "vitest";
import { LEGENDARY_LOOKS } from "../content/athleteLooks";
import { SECRET_LEGENDARY_IDS } from "../content/secretLegendaries";
import { SPECIAL_COLLABORATORS } from "../content/specialCollaborators";
import { baseAppearance, validAppearance } from "./athleteAppearance";
import { createInitialState, gameReducer } from "./engine";
import { getMemberFavorites, setMemberAppearance, toggleMemberFavorite } from "./memberPreferences";
import { exportGame, importGame } from "./save";
import type { Contact, FormId } from "./types";

function member(forms: FormId[]) {
  const state = createInitialState(Date.now(), "Preside", false);
  const contact: Contact = {
    id: "greta", gender: "female", firstName: "Greta", lastName: "Riva", email: "g@esempio.it",
    source: "event", acquiredAt: Date.now(), rarity: "common", status: "enrolled", forms, favorite: true,
  };
  state.contacts.push(contact);
  state.school.activeMembers++;
  return { state, contact };
}

describe("Aspetto degli iscritti", () => {
  it("conserva l'aspetto al rientro e lo elimina insieme alla stella", () => {
    const { state, contact } = member(["form-1", "form-2", "course-y"]);
    const appearance = { hair: "braid", blade: "#ff52cc", tunic: "#32b87c" } as const;
    const updated = gameReducer(state, { type: "SET_MEMBER_APPEARANCE", contactId: contact.id, appearance });
    expect(updated.randomSeed).toBe(state.randomSeed);
    expect(contact.appearance).toBeUndefined();
    const restored = importGame(exportGame(updated))!;
    expect(restored.contacts.find(c => c.id === contact.id)).toMatchObject({ gender: "female", appearance });
    const removed = toggleMemberFavorite(restored, contact.id);
    expect(setMemberAppearance(removed, contact.id, appearance)).toBe(removed);
    const original = importGame(exportGame(removed))!.contacts.find(c => c.id === contact.id)!;
    expect(original.favorite).toBeFalsy();
    expect(original.appearance).toBeUndefined();
    expect(baseAppearance(original)).toEqual(baseAppearance(contact));
    expect(getMemberFavorites(toggleMemberFavorite(removed, contact.id).contacts)[0].appearance).toBeUndefined();
    expect(getMemberFavorites(setMemberAppearance(restored, contact.id, {}).contacts)[0].appearance).toBeUndefined();
  });

  it("conserva le stelle delle vecchie scuole e permette aggiunte solo sotto le 50", () => {
    const { state, contact } = member(["form-1"]);
    state.contacts = Array.from({ length: 52 }, (_, i) => ({
      ...contact, id: String(i), email: `greta${i}@esempio.it`, favorite: i < 51,
    }));
    state.school.activeMembers = state.contacts.length;
    const restored = importGame(exportGame(state))!;
    expect(getMemberFavorites(restored.contacts)).toHaveLength(51);
    const add = { type: "TOGGLE_MEMBER_FAVORITE", contactId: "51" } as const;
    expect(gameReducer(restored, add)).toBe(restored);
    const full = toggleMemberFavorite(restored, "0");
    expect(gameReducer(full, add)).toBe(full);
    const available = toggleMemberFavorite(full, "1");
    const added = gameReducer(available, add);
    expect(getMemberFavorites(added.contacts)).toHaveLength(50);
    expect(added.contacts.find(c => c.id === "51")?.favorite).toBe(true);
    expect(toggleMemberFavorite(added, "1")).toBe(added);
  });

  it("protegge sesso, divisa e lama anche quando l'azione arriva fuori dall'editor", () => {
    const { state, contact } = member(["form-1", "form-2"]);
    const id = contact.id;
    expect(setMemberAppearance(state, id, { hair: "curl" })).toBe(state);
    expect(setMemberAppearance(state, id, { blade: "#ff52cc" })).toBe(state);
    expect(setMemberAppearance(state, id, { tunic: "#32b87c" })).toBe(state);
    expect(setMemberAppearance(state, id, { hair: "bun" })).not.toBe(state);
    expect(validAppearance(contact, JSON.parse('{"gender":"male"}'))).toBe(false);
    expect(validAppearance(contact, { blade: "#ffd166" })).toBe(false);
    expect(validAppearance(contact, { blade: "url(#custom)" })).toBe(false);
    expect(validAppearance(contact, { hair: "bob" })).toBe(true);
    expect(validAppearance({ ...contact, rarity: "legendary" }, { blade: "#ffd166" })).toBe(true);
  });

  it("ricostruisce le vecchie schede e assegna i preset per identità anche in una nuova scuola", () => {
    const ids = [...SPECIAL_COLLABORATORS.map(person => person.id), ...SECRET_LEGENDARY_IDS];
    for (const specialProfileId of ids) {
      expect(baseAppearance({ id: "nuova-scuola", specialProfileId })).toEqual(LEGENDARY_LOOKS[specialProfileId]);
    }
    const legacy = { id: "maria-1", firstName: "Maria" };
    expect(baseAppearance(legacy)).toEqual(baseAppearance({ ...legacy, gender: "female" }));
  });
});
