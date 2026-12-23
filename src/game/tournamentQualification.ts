import { getNextTournamentLevel, TOURNAMENT_DEFINITIONS } from "../content/tournaments";
import { returningPodiums } from "./tournamentSelection";
import type { GameState, TournamentLevel, TournamentResult, TournamentState } from "./types";

export type QualificationDestination = Exclude<
  TournamentLevel,
  "school" | "chronicles"
>;

export type QualificationSlotCount = 6 | 12;

const TWELVE_SLOT_MEMBER_THRESHOLD: Record<QualificationDestination, number> = {
  academy: 100,
  national: 300,
  champions: 501,
};

/**
 * Returns the total positions in the source tournament ranking that advance
 * to the destination level. The caller captures activeMembers when the source
 * tournament completes, so later membership changes do not rewrite the result.
 */
export function getQualificationSlotCount(
  destination: QualificationDestination,
  activeMembers: number,
): QualificationSlotCount {
  return activeMembers >= TWELVE_SLOT_MEMBER_THRESHOLD[destination] ? 12 : 6;
}

/** Anche chi salta un livello può rientrare dal podio di una gara successiva. */
export function nextPodiumQualification(
  state: GameState, after: TournamentLevel, season: number,
): TournamentState["qualification"] {
  let level = getNextTournamentLevel(after);
  while (level && level !== "school" && level !== "chronicles") {
    const invites = returningPodiums(state.tournaments.results, level, season, state.contacts);
    if (invites.length) {
      const contactIds = invites.map((athlete) => athlete.ownedContactId!);
      return { level, season, contactIds, podiumContactIds: contactIds };
    }
    level = getNextTournamentLevel(level);
  }
  return undefined;
}

export function getCircuitQualification(result: TournamentResult): TournamentState["qualification"] {
  const level = getNextTournamentLevel(result.level);
  if (!level || level === "school" || level === "chronicles") return undefined;
  const podiumContactIds = (result.podiumInvites ?? []).flatMap((p) => p.ownedContactId ?? []);
  const regular = result.qualifiers.flatMap((entry) => entry.ownedContactId ?? []);
  const contactIds = [...new Set([...podiumContactIds, ...regular])];
  if (!contactIds.length) return undefined;
  return {
    level,
    season: result.season,
    contactIds,
    ...(podiumContactIds.length ? { podiumContactIds } : {}),
    slotCount: result.qualificationAllocation?.slotCount,
    activeMembersAtQualification: result.qualificationAllocation?.activeMembers,
  };
}

/** Older Chronicles cleared the delegation even when the next round was still ahead. */
export function restoreCircuitQualification(state: GameState): GameState {
  const { qualification, results, missedTournaments } = state.tournaments;
  if (qualification || results.at(-1)?.level !== "chronicles") return state;
  const last = [...results].reverse().find((result) => result.level !== "chronicles");
  if (!last || !Array.isArray(last.qualifiers)) return state;
  const restored = getCircuitQualification(last);
  if (!restored) return state;
  const month = restored.season * 12 + TOURNAMENT_DEFINITIONS[restored.level].calendarMonth;
  if (state.school.currentMonth > month ||
    state.school.currentMonth < last.season * 12 ||
    missedTournaments.some((entry) => entry.level === restored.level && entry.season === restored.season)
  ) return state;
  const enrolled = new Set(state.contacts.filter((c) => c.status === "enrolled").map((c) => c.id));
  return {
    ...state,
    tournaments: {
      ...state.tournaments,
      qualification: restored,
      immuneContactIds: restored.contactIds.filter((id) => enrolled.has(id)),
    },
  };
}
