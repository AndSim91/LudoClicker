import { describe, expect, it } from "vitest";
import { createInitialState, gameReducer } from "./engine";
import { applyTickChanges, tickChanges } from "./tickChanges";
import type { Collaborator, GameState } from "./types";

function school(): GameState {
  const state = createInitialState(1_000, "Scuola", false);
  const contacts = Array.from({ length: 85 }, (_, i) => ({ ...state.contacts[0], id: String(i) }));
  const collaborators = contacts.map(({ id }): Collaborator => ({
    id: "c" + id, contactId: id, displayName: "Persona " + id, joinedAt: 1_000,
    forms: ["form-1"], instructorForms: [], rarity: "rare", assignment: "writing",
  }));
  return { ...state, contacts, collaborators };
}

describe("Sincronizzazione del motore in background", () => {
  it("riusa gli oggetti spostati e conserva gli aggiornamenti contemporanei alla Maestria", () => {
    const before = school();
    const after: GameState = {
      ...before,
      appearancePurchases: ["blue"],
      contacts: before.contacts.slice(2).reverse(),
      collaborators: before.collaborators.map((person, i) => ({
        ...person,
        mastery: { instructor: 0, events: 0, writing: 5, equipment: 0 },
        ...(i === 0 && { forms: ["form-1", "form-2"] }),
      })),
    };
    const changes = structuredClone(tickChanges(before, after));
    const restored = applyTickChanges(before, changes);
    expect(restored).toStrictEqual(after);
    expect(restored.contacts[0]).toBe(before.contacts.at(-1));
    expect(restored.collaborators[1].forms).toBe(before.collaborators[1].forms);
    expect(changes.mastery).toHaveLength(84);
    expect(before.collaborators[1].mastery).toBeUndefined();
    expect(applyTickChanges(restored, structuredClone(tickChanges(after, before)))).toStrictEqual(before);
    expect(applyTickChanges(before, tickChanges(before, before))).toBe(before);
  });

  it("produce lo stesso stato del motore locale dopo più passi e un clic", () => {
    let expected = school();
    let worker = structuredClone(expected);
    let page = expected;
    for (let now = 2_000; now <= 7_000; now += 1_000) {
      if (now === 4_000) {
        const click = { type: "WRITE", now } as const;
        const clicked = gameReducer(page, click);
        worker = applyTickChanges(worker, structuredClone(tickChanges(page, clicked)));
        page = clicked;
        expected = gameReducer(expected, click);
      }
      const action = { type: "TICK", now, minStepMs: 1_000 } as const;
      expected = gameReducer(expected, action);
      const result = gameReducer(worker, action);
      page = applyTickChanges(page, structuredClone(tickChanges(worker, result)));
      worker = result;
      expect(page).toStrictEqual(expected);
    }
  });
});
