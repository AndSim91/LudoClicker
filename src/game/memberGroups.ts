import { getAthleteBaseBonus, getAthleteGeneticsMultiplier } from "./reputation";
import { prospectGender } from "./athleteAppearance";
import { createRandomProspect } from "../content/prospectDirectory";
import { getAthleteImmunityStatus, getYearlyRiskReduction, isAthleteImmuneFromDeparture } from "./athleteImmunity";
import { advanceRandomSeed, RARITY_BASE_RANGE, rollAthleteBaseStats } from "./athleteStats";
import { getFormTrainingYear, getSchoolYear } from "./calendar";
import { isAgonistCourseUnlocked } from "../content/upgrades";
import { GAME_CONFIG } from "./config";
import { drainByPriority } from "./drainByPriority";
import { makeGameId } from "./ids";
import { getContactsById } from "./runtimeIndexes";
import { nextRandom } from "./random";
import type { Contact, GameState, MemberGroup } from "./types";

// Fase 7.5: ordinary members beyond GAME_CONFIG.materialEnrolledMembersLimit live as
// counters (Preparazione atletica only reaches people, so grouped members never grow). Below the limit nothing changes, so ordinary games never see a group.

export function getGroupedMemberCount(state: Pick<GameState, "memberGroups">): number {
  let count = 0;
  for (const group of state.memberGroups ?? []) count += group.count;
  return count;
}

/** The member-shaped view of a group that the rules need (no id, name or stats). */
export function getGroupMemberProfile(group: MemberGroup, currentMonth: number) {
  return {
    id: "",
    rarity: group.rarity,
    forms: group.forms,
    formBranchPreferences: group.formBranchPreferences ?? [],
    enrolledMonth: group.recentEnrolledMonth ?? getOldEnrollmentMonth(currentMonth),
    lastFormTrainingYear: group.lastFormTrainingYear,
    formTrainingYearCount: group.formTrainingYearCount,
    lastAgonistCourseYear: group.lastAgonistCourseYear,
  };
}

/** A month far enough back to give no protection from the yearly departures. */
function getOldEnrollmentMonth(currentMonth: number): number {
  const month = Math.max(1, Math.floor(currentMonth));
  return Math.max(1, month - ((month - 1) % 12) - 1);
}

function isRecentEnrollment(enrolledMonth: number | undefined, currentMonth: number): boolean {
  if (enrolledMonth === undefined) return false;
  return getAthleteImmunityStatus(
    { currentMonth },
    { id: "", rarity: "common", enrolledMonth, lastFormTrainingYear: undefined },
  ).reasons.includes("recent-enrollment");
}

function toGroupFields(
  member: {
    rarity: MemberGroup["rarity"];
    source: Contact["source"];
    forms: Contact["forms"];
    enrolledMonth?: number;
    lastFormTrainingYear?: number;
    formTrainingYearCount?: number;
    formBranchPreferences?: Contact["formBranchPreferences"];
    lastAgonistCourseYear?: number;
  },
  currentMonth: number,
): Omit<MemberGroup, "count"> {
  const trainingStillCounts = member.lastFormTrainingYear !== undefined && (
    member.lastFormTrainingYear === getSchoolYear(currentMonth) ||
    member.lastFormTrainingYear === getFormTrainingYear(currentMonth)
  );
  return {
    rarity: member.rarity,
    source: member.source,
    forms: [...member.forms],
    ...(isRecentEnrollment(member.enrolledMonth, currentMonth)
      ? { recentEnrolledMonth: member.enrolledMonth }
      : {}),
    ...(trainingStillCounts
      ? {
          lastFormTrainingYear: member.lastFormTrainingYear,
          formTrainingYearCount: member.formTrainingYearCount,
        }
      : {}),
    ...(member.formBranchPreferences?.length
      ? { formBranchPreferences: [...member.formBranchPreferences] }
      : {}),
    // One Corso Agonisti a year: the year stays only while it still blocks a second one.
    ...(member.lastAgonistCourseYear === getFormTrainingYear(currentMonth)
      ? { lastAgonistCourseYear: member.lastAgonistCourseYear }
      : {}),
  };
}

function groupKey(group: Omit<MemberGroup, "count">): string {
  return [
    group.rarity,
    group.source,
    group.forms.join(","),
    group.recentEnrolledMonth ?? "",
    group.lastFormTrainingYear ?? "",
    group.formTrainingYearCount ?? "",
    group.formBranchPreferences?.join(",") ?? "",
    group.lastAgonistCourseYear ?? "",
  ].join("|");
}

type GroupableContact = Contact & { rarity: MemberGroup["rarity"] };

function mergeGroups(
  groups: Iterable<MemberGroup>,
  currentMonth: number,
  added: readonly GroupableContact[] = [],
): MemberGroup[] {
  const merged = new Map<string, MemberGroup>();
  function add(fields: Omit<MemberGroup, "count">, count: number) {
    const key = groupKey(fields);
    const existing = merged.get(key);
    if (existing) existing.count += count;
    else merged.set(key, { ...fields, count });
  }
  for (const group of groups) {
    if (group.count <= 0) continue;
    add(toGroupFields({ ...group, enrolledMonth: group.recentEnrolledMonth }, currentMonth), group.count);
  }
  for (const contact of added) add(toGroupFields(contact, currentMonth), 1);
  return [...merged.values()];
}

/** Comuni first, then Rari, then Ultra Rari (Andrea, 13/10). */
const GROUPING_RARITY_ORDER: Record<MemberGroup["rarity"], number> = { common: 0, rare: 1, "ultra-rare": 2 };

/** A natural talent: natural Arena + Stile near the best roll of the rarity. */
function isNaturalTalent(
  contact: GroupableContact,
  geneticsMultiplier: number,
  baseBonus: number,
): boolean {
  const best = (RARITY_BASE_RANGE[contact.rarity][1] + baseBonus) * 2 * geneticsMultiplier;
  return (contact.arenaBase ?? 0) + (contact.styleBase ?? 0) >= best * GAME_CONFIG.materialTalentShare;
}

function isGroupable(
  contact: Contact,
  keep: ReadonlySet<string>,
  geneticsMultiplier: number,
  baseBonus: number,
): contact is GroupableContact {
  return contact.status === "enrolled" &&
    contact.rarity !== "legendary" &&
    !contact.specialProfileId &&
    !contact.secretLegendaryId &&
    !contact.favorite &&
    !contact.appearance &&
    !contact.training &&
    !contact.tournamentExperience &&
    !keep.has(contact.id) &&
    !isNaturalTalent(contact as GroupableContact, geneticsMultiplier, baseBonus);
}

/**
 * Natural values plus Corso Agonisti bonuses: the strongest athletes stay people.
 * A grouped member keeps neither the bonuses nor the course count (Andrea, 05/10).
 */
function getGroupingStrength(contact: Contact): number {
  return (contact.arenaBase ?? 0) + (contact.styleBase ?? 0) +
    (contact.agonistCourseArenaBonus ?? 0) + (contact.agonistCourseStyleBonus ?? 0);
}

/** Contacts that other records point to, or that hold a role, stay objects. */
function getContactsToKeep(state: GameState): Set<string> {
  const keep = new Set<string>();
  for (const email of state.emails) keep.add(email.contactId);
  for (const outcome of state.pendingEmailOutcomes) keep.add(outcome.contactId);
  for (const trial of state.scheduledTrials) keep.add(trial.contactId);
  for (const collaborator of state.collaborators) keep.add(collaborator.contactId);
  for (const id of state.tournaments.qualification?.contactIds ?? []) keep.add(id);
  for (const id of state.tournaments.immuneContactIds) keep.add(id);
  // Mantieni l'identità dei medagliati fino a quando si assegnano gli inviti dell'anno dopo.
  for (const result of state.tournaments.results) {
    if (result.level === "school" || result.level === "chronicles") continue;
    const ids = new Set([...result.arenaPodium, ...result.stylePodium].map((p) => p.participantId));
    for (const p of result.participants) if (p.ownedContactId && ids.has(p.id)) keep.add(p.ownedContactId);
  }
  return keep;
}

const enrolledCountCache = new WeakMap<readonly Contact[], number>();

export function countEnrolledContacts(contacts: readonly Contact[]): number {
  const cached = enrolledCountCache.get(contacts);
  if (cached !== undefined) return cached;
  let count = 0;
  for (const contact of contacts) if (contact.status === "enrolled") count += 1;
  enrolledCountCache.set(contacts, count);
  return count;
}

/**
 * Groups the ordinary members beyond the limit: Comuni first, then Rari, then Ultra
 * Rari, the weakest first in each, so the strongest athletes stay people.
 */
export function groupExcessMembers(state: GameState): GameState {
  const excess = countEnrolledContacts(state.contacts) - GAME_CONFIG.materialEnrolledMembersLimit;
  if (excess <= 0) return state;
  const keep = getContactsToKeep(state);
  const geneticsMultiplier = getAthleteGeneticsMultiplier(state);
  const baseBonus = getAthleteBaseBonus(state);
  const candidates: { contact: GroupableContact; strength: number; index: number }[] = [];
  for (const contact of state.contacts) {
    if (!isGroupable(contact, keep, geneticsMultiplier, baseBonus)) continue;
    candidates.push({ contact, strength: getGroupingStrength(contact), index: candidates.length });
  }
  if (candidates.length === 0) return state;

  type Candidate = (typeof candidates)[number];
  const compare = (left: Candidate, right: Candidate) =>
    GROUPING_RARITY_ORDER[left.contact.rarity] - GROUPING_RARITY_ORDER[right.contact.rarity] ||
    left.strength - right.strength || left.index - right.index;
  // Di solito servono solo 251 schede. Per le importazioni di massa conviene
  // invece ordinare tutta la lista una sola volta.
  const ordered = excess * 2 >= candidates.length
    ? candidates.sort(compare)
    : drainByPriority(candidates, compare);
  const added: GroupableContact[] = [];
  const grouped = new Set<string>();
  for (const { contact } of ordered) {
    added.push(contact);
    grouped.add(contact.id);
    if (added.length === excess) break;
  }
  return {
    ...state,
    contacts: state.contacts.filter((contact) => !grouped.has(contact.id)),
    memberGroups: mergeGroups(state.memberGroups ?? [], state.school.currentMonth, added),
  };
}

/** Turns up to `amount` members of the chosen groups back into people. */
export function materializeGroupedMembers(
  state: GameState,
  amount: number,
  now: number,
  order: (left: MemberGroup, right: MemberGroup) => number = () => 0,
  accept: (group: MemberGroup) => boolean = () => true,
): GameState {
  const groups = [...(state.memberGroups ?? [])];
  if (amount <= 0 || groups.length === 0) return state;
  const indexes = groups.map((_, index) => index)
    .filter((index) => accept(groups[index]))
    .sort((left, right) => order(groups[left], groups[right]));
  if (indexes.length === 0) return state;
  const existing = getContactsById(state.contacts);
  const created: Contact[] = [];
  let seed = state.randomSeed;
  let suffix = state.contacts.length;
  const geneticsMultiplier = getAthleteGeneticsMultiplier(state);
  const baseBonus = getAthleteBaseBonus(state);
  for (const index of indexes) {
    const group = groups[index];
    const profile = getGroupMemberProfile(group, state.school.currentMonth);
    let remaining = group.count;
    while (remaining > 0 && created.length < amount) {
      const { firstName, lastName, email } = createRandomProspect(seed);
      const stats = rollAthleteBaseStats(advanceRandomSeed(seed, 3), group.rarity, undefined, geneticsMultiplier, baseBonus);
      seed = stats.nextSeed;
      // Il suffisso cresce anche in caso di collisione con una scheda già presente.
      let id = makeGameId("member", now, suffix++);
      while (existing.has(id)) id = makeGameId("member", now, suffix++);
      created.push({
        id,
        firstName,
        gender: prospectGender(firstName),
        lastName,
        email,
        source: group.source,
        acquiredAt: now,
        status: "enrolled",
        rarity: group.rarity,
        forms: [...group.forms],
        arenaBase: stats.arena,
        styleBase: stats.style,
        tournamentExperience: 0,
        agonistCourseCompletions: 0,
        agonistCourseArenaBonus: 0,
        agonistCourseStyleBonus: 0,
        formBranchPreferences: [...(group.formBranchPreferences ?? [])],
        enrolledMonth: profile.enrolledMonth,
        lastFormTrainingYear: group.lastFormTrainingYear,
        formTrainingYearCount: group.formTrainingYearCount,
        ...(group.lastAgonistCourseYear !== undefined
          ? { lastAgonistCourseYear: group.lastAgonistCourseYear }
          : {}),
      });
      remaining -= 1;
    }
    if (remaining !== group.count) groups[index] = { ...group, count: remaining };
    if (created.length >= amount) break;
  }
  if (created.length === 0) return state;
  const remaining = groups.filter((group) => group.count > 0);
  return {
    ...state,
    randomSeed: seed,
    contacts: [...state.contacts, ...created],
    memberGroups: remaining.length > 0 ? remaining : undefined,
  };
}

/** Exact for small groups, normal approximation for large ones. */
export function sampleBinomial(
  trials: number,
  probability: number,
  seed: number,
): [successes: number, nextSeed: number] {
  if (trials <= 0 || probability <= 0) return [0, seed];
  if (probability >= 1) return [trials, seed];
  let next = seed;
  if (trials <= 64) {
    let successes = 0;
    for (let trial = 0; trial < trials; trial += 1) {
      const [roll, after] = nextRandom(next);
      next = after;
      if (roll < probability) successes += 1;
    }
    return [successes, next];
  }
  // ponytail: normal approximation, exact enough above 64 trials; swap for an exact
  // sampler only if a balance test ever needs the tails.
  const [first, afterFirst] = nextRandom(next);
  const [second, afterSecond] = nextRandom(afterFirst);
  const gaussian = Math.sqrt(-2 * Math.log(Math.max(first, Number.EPSILON))) *
    Math.cos(2 * Math.PI * second);
  const mean = trials * probability;
  const deviation = Math.sqrt(trials * probability * (1 - probability));
  return [Math.min(trials, Math.max(0, Math.round(mean + gaussian * deviation))), afterSecond];
}

/** Yearly departures of the grouped members; the departed leave as archived contacts. */
export function departGroupedMembers(
  state: GameState,
  getChance: (group: MemberGroup, reduction: (riskReduction: number) => number) => number,
  /** School size before the departures (course protection below 500). */
  activeMembers = state.school.activeMembers,
): { state: GameState; departed: number } {
  const groups = state.memberGroups;
  if (!groups?.length) return { state, departed: 0 };
  const context = {
    currentMonth: state.school.currentMonth,
    tournamentQualification: state.tournaments.qualification,
    activeMembers,
    agonistCourseGrantsStats: isAgonistCourseUnlocked(state.upgrades),
  };
  let seed = state.randomSeed;
  let departed = 0;
  const contactsBySource = { ...state.historyArchive.contactsBySource };
  const remaining = groups.map((group) => {
    const profile = getGroupMemberProfile(group, context.currentMonth);
    const immunity = getAthleteImmunityStatus(context, profile);
    if (isAthleteImmuneFromDeparture(immunity, "annual-rollout")) return group;
    const chance = getChance(group, (riskReduction) => getYearlyRiskReduction(immunity, riskReduction));
    const [leaving, after] = sampleBinomial(group.count, chance, seed);
    seed = after;
    if (leaving === 0) return group;
    departed += leaving;
    const archived = contactsBySource[group.source];
    contactsBySource[group.source] = { ...archived, total: archived.total + leaving };
    return { ...group, count: group.count - leaving };
  });
  if (departed === 0) return { state: { ...state, randomSeed: seed }, departed };
  const kept = mergeGroups(remaining, context.currentMonth);
  return {
    departed,
    state: {
      ...state,
      randomSeed: seed,
      memberGroups: kept.length > 0 ? kept : undefined,
      historyArchive: { ...state.historyArchive, contactsBySource },
      school: {
        ...state.school,
        activeMembers: Math.max(0, state.school.activeMembers - departed),
      },
      statistics: {
        ...state.statistics,
        membersDeparted: state.statistics.membersDeparted + departed,
      },
    },
  };
}

/** Adds ordinary members straight into a group (admin tools and benchmarks). */
export function addGroupedMembers(
  state: GameState,
  member: Parameters<typeof toGroupFields>[0],
  count: number,
): GameState {
  if (count <= 0) return state;
  const currentMonth = state.school.currentMonth;
  return {
    ...state,
    memberGroups: mergeGroups(
      [...(state.memberGroups ?? []), { ...toGroupFields(member, currentMonth), count }],
      currentMonth,
    ),
  };
}

/** Removes grouped members without archiving them (admin corrections only). */
export function removeGroupedMembers(state: GameState, count: number): GameState {
  let remaining = count;
  const groups = (state.memberGroups ?? []).map((group) => {
    const removed = Math.min(remaining, group.count);
    remaining -= removed;
    return { ...group, count: group.count - removed };
  }).filter((group) => group.count > 0);
  return remaining === count
    ? state
    : { ...state, memberGroups: groups.length > 0 ? groups : undefined };
}
