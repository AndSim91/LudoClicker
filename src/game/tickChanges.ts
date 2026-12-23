import type { Collaborator, GameState } from "./types";

type Key = keyof GameState;
interface ListChange {
  key: Key;
  length: number;
  entries: [number, unknown][];
  moved: [number, number][];
}

export interface TickChanges {
  fields: Partial<GameState>;
  removed: Key[];
  lists: ListChange[];
  mastery: [number, Collaborator["mastery"]][];
}

export function onlyMasteryChanged(previous: Collaborator, next: Collaborator) {
  if (previous.mastery === next.mastery || !Object.hasOwn(next, "mastery")) return false;
  for (const key of Object.keys(next) as (keyof Collaborator)[]) {
    if (key !== "mastery" && (previous[key] !== next[key] || !Object.hasOwn(previous, key))) return false;
  }
  return Object.keys(previous).every(key => Object.hasOwn(next, key));
}

// Il motore aggiorna lo stato in modo immutabile. Le due copie partono dalla
// stessa partita: per le liste lunghe bastano le posizioni che sono cambiate.
export function tickChanges(before: GameState, after: GameState): TickChanges {
  const fields: Partial<GameState> = {};
  const lists: ListChange[] = [];
  const mastery: TickChanges["mastery"] = [];
  const removed = (Object.keys(before) as Key[]).filter(key => !Object.hasOwn(after, key));
  for (const key of Object.keys(after) as Key[]) {
    const previous = before[key];
    const next = after[key];
    if (previous === next && Object.hasOwn(before, key)) continue;
    if (Array.isArray(previous) && Array.isArray(next) && next.length > 64) {
      const entries: ListChange["entries"] = [];
      const moved: ListChange["moved"] = [];
      let positions: Map<unknown, number> | undefined;
      for (let i = 0; i < next.length; i++) {
        if (i < previous.length && previous[i] === next[i]) continue;
        // L'esperienza avanza per tutto lo staff. Conserviamo percorsi e
        // aspetto per non ricostruire la formazione in palestra a ogni passo.
        if (key === "collaborators" && before.collaborators[i] &&
            onlyMasteryChanged(before.collaborators[i], after.collaborators[i])) {
          mastery.push([i, after.collaborators[i].mastery]);
          continue;
        }
        // Nuovi contatti in testa o archiviazione: riusa le righe traslate.
        if (key === "contacts") {
          positions ??= new Map(before.contacts.map((person, index) => [person, index]));
          const index = positions.get(next[i]);
          if (index !== undefined) {
            moved.push([i, index]);
            continue;
          }
        }
        entries.push([i, next[i]]);
      }
      lists.push({ key, length: next.length, entries, moved });
    } else {
      Object.assign(fields, { [key]: next });
    }
  }
  return { fields, removed, lists, mastery };
}

export function applyTickChanges(before: GameState, changes: TickChanges): GameState {
  const { fields, removed, lists } = changes;
  if (!lists.length && !removed.length && !Object.keys(fields).length) return before;
  const next = { ...before, ...fields };
  for (const key of removed) delete next[key];
  for (const { key, length, entries, moved } of lists) {
    const original = before[key] as unknown[];
    const array = original.slice(0, length);
    array.length = length;
    for (const [i, index] of moved) array[i] = original[index];
    for (const [i, value] of entries) array[i] = value;
    Object.assign(next, { [key]: array });
  }
  for (const [i, mastery] of changes.mastery) {
    next.collaborators[i] = { ...before.collaborators[i], mastery };
  }
  return next;
}
