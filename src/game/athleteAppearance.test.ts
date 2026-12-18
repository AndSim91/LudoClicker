import { describe, expect, it } from "vitest";
import { LEGENDARY_LOOKS } from "../content/athleteLooks";
import { SECRET_LEGENDARY_IDS } from "../content/secretLegendaries";
import { SPECIAL_COLLABORATORS } from "../content/specialCollaborators";
import { baseAppearance, validAppearance } from "./athleteAppearance";
import { createInitialState, gameReducer } from "./engine";
import { setMemberAppearance, toggleMemberFavorite } from "./memberPreferences";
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
  it("salva solo modifiche valide dei preferiti e le conserva al rientro e togliendo la stella", () => {
    const { state, contact } = member(["form-1", "form-2", "course-y"]);
    const appearance = { hair: "braid", blade: "#ff52cc", tunic: "#32b87c" } as const;
    const updated = gameReducer(state, { type: "SET_MEMBER_APPEARANCE", contactId: contact.id, appearance });
    const removed = toggleMemberFavorite(updated, contact.id);
    expect(setMemberAppearance(removed, contact.id, {})).toBe(removed);
    expect(updated.randomSeed).toBe(state.randomSeed);
    expect(contact.appearance).toBeUndefined();
    const restored = importGame(exportGame(removed))!;
    expect(restored.contacts.find(c => c.id === contact.id)).toMatchObject({ gender: "female", appearance });
    const reset = setMemberAppearance(toggleMemberFavorite(restored, contact.id), contact.id, {});
    expect(reset.contacts.find(c => c.id === contact.id)?.appearance).toBeUndefined();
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
