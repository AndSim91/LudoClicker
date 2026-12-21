import {
  getSecretLegendaryBase,
  getSecretLegendaryProfile,
} from "../../content/secretLegendaries";
import type { LudodexLegendary } from "../../content/ludowiki";
import { DEFAULT_LEGENDARY_STATS, getContactBaseStats } from "../../game/athleteStats";
import type {
  Contact,
  GameState,
  SpecialCollaboratorId,
} from "../../game/types";

export interface LegendaryDossier {
  arenaBase: number;
  styleBase: number;
  currentStatus: "enrolled" | "departed" | "remembered" | "external";
}

const legendaryContacts = new WeakMap<readonly Contact[], ReadonlyMap<SpecialCollaboratorId, Contact>>();

/** Catalogo e dossier usano lo stesso contatto, prima l'iscritto e poi il più recente. */
export function getLegendaryContact(contacts: readonly Contact[], profileId: SpecialCollaboratorId) {
  const cached = legendaryContacts.get(contacts);
  if (cached) return cached.get(profileId);
  const byProfile = new Map<SpecialCollaboratorId, Contact>();
  for (const contact of contacts) {
    const id = contact.secretLegendaryId ?? contact.specialProfileId;
    if (!id) continue;
    const previous = byProfile.get(id);
    if (previous?.status === "enrolled") continue;
    if (!previous || contact.status === "enrolled" || contact.acquiredAt >= previous.acquiredAt) {
      byProfile.set(id, contact);
    }
  }
  legendaryContacts.set(contacts, byProfile);
  return byProfile.get(profileId);
}

export { getDiscoveredLegendaryIds } from "../../game/legendaryDiscovery";

/** Never met, met but never enrolled (partial card), or enrolled at least once (full dossier). */
export type LudodexStatus = "unknown" | "encountered" | "enrolled";

export function getLudodexStatus(
  state: Pick<GameState, "legendaryCollaborators">,
  discoveredIds: ReadonlySet<SpecialCollaboratorId>,
  profileId: SpecialCollaboratorId,
): LudodexStatus {
  if (discoveredIds.has(profileId)) return "enrolled";
  return state.legendaryCollaborators.encounteredProfileIds.includes(profileId) ? "encountered" : "unknown";
}

export function getLegendaryEnrollmentCount(
  state: Pick<GameState, "legendaryCollaborators">,
  profileId: SpecialCollaboratorId,
): number {
  return Math.max(1, state.legendaryCollaborators.enrollmentCounts?.[profileId] ?? 0);
}

export function getLegendaryDossier(
  state: Pick<GameState, "contacts" | "legendaryCollaborators">,
  legendary: LudodexLegendary,
): LegendaryDossier {
  if (legendary.external && legendary.secretLegendaryId) {
    // No base for who never enrolls: the dossier shows the tournament values.
    const [arenaBase, styleBase] = getSecretLegendaryProfile(legendary.secretLegendaryId).tournament;
    return { arenaBase, styleBase, currentStatus: "external" };
  }
  const contact = getLegendaryContact(state.contacts, legendary.id);
  if (contact) {
    const baseStats = getContactBaseStats(contact);
    return {
      arenaBase: baseStats.arena,
      styleBase: baseStats.style,
      currentStatus: contact.status === "enrolled" ? "enrolled" : "departed",
    };
  }

  const retained = state.legendaryCollaborators.retainedProgress[legendary.id];
  const [secretArena, secretStyle] = legendary.secretLegendaryId
    ? getSecretLegendaryBase(legendary.secretLegendaryId)
    : DEFAULT_LEGENDARY_STATS;
  const arenaBase = retained?.arenaBase ?? secretArena;
  const styleBase = retained?.styleBase ?? secretStyle;
  return {
    arenaBase,
    styleBase,
    currentStatus: "remembered",
  };
}
