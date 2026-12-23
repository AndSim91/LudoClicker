import { hasAnyTraining } from "./trainingSlots";
import { getEquipmentAutomaticRepairTarget } from "./equipment";
import { getInstructorTeachingCounts } from "./runtimeIndexes";
import { getTrainingLoads } from "./trainingLoad";
import { selectActiveEmail, selectAthleticPreparationInstructorIds } from "./selectors";
import type {
  Collaborator,
  CollaboratorMasteryRole,
  GameState,
} from "./types";

/** Whether a sector has work right now (Instructors are judged per person). */
function isSectorWorking(state: GameState, role: CollaboratorMasteryRole): boolean {
  switch (role) {
    case "writing":
      return state.unlocks.social || selectActiveEmail(state)?.status === "writing";
    case "events":
      return state.acquisitionEvents.some((event) => event.status === "running");
    case "equipment":
      return getEquipmentAutomaticRepairTarget(state.equipment) !== undefined;
    case "gadget":
      return state.gadgets.activeWorks.length > 0 ||
        Object.values(state.gadgets.products).some((product) => product.accepted);
    default:
      return false;
  }
}

/**
 * `preparing`: the Istruttori in Preparazione atletica, when the caller loops over
 * all collaborators. Computing it once per loop instead of once per person turns
 * a quadratic scan into a linear one (motore, 20/10/2026: a third of the time with
 * a thousand collaborators).
 */
export function isPrimarySectorIdle(
  state: GameState,
  collaborator: Collaborator,
  preparing?: () => ReadonlySet<string>,
): boolean {
  const role = collaborator.assignment;
  if (!role) return false;
  if (role !== "instructor") return !isSectorWorking(state, role);
  // Anche il Tecnico che tiene una classe di colleghi è al lavoro.
  if (hasAnyTraining(collaborator) || getTrainingLoads(state).has(collaborator.id)) return false;
  const teaching = getInstructorTeachingCounts(
    state.contacts,
    state.collaborators,
  ).get(collaborator.id) ?? 0;
  if (teaching > 0) return false;
  // Same rule as the Preparazione itself (15/10/2026): in summer it goes on, slower,
  // so an Istruttore preparing athletes is not «fermo» and does not also help elsewhere.
  return !(preparing?.() ?? selectAthleticPreparationInstructorIds(state)).has(collaborator.id);
}

/** The Istruttori in Preparazione atletica, computed at most once per loop over the collaborators. */
export function athleticPreparationOnce(state: GameState): () => ReadonlySet<string> {
  let ids: ReadonlySet<string> | undefined;
  return () => (ids ??= selectAthleticPreparationInstructorIds(state));
}
