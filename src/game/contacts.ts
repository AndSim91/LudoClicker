import { getAthleteBaseBonus, getAthleteGeneticsMultiplier } from "./reputation";
import { getUpgradeEffectTotal } from "../content/upgrades";
import { prospectGender } from "./athleteAppearance";
import { createRandomProspect } from "../content/prospectDirectory";
import { createLegendaryEmailAddress } from "../content/emailAddresses";
import { PERSON_RARITIES } from "../content/rarities";
import {
  SECRET_LEGENDARIES,
  SECRET_LEGENDARY_IDS,
  type SecretLegendaryProfile,
} from "../content/secretLegendaries";
import { SPECIAL_COLLABORATORS, type SpecialCollaboratorProfile } from "../content/specialCollaborators";
import { GAME_CONFIG } from "./config";
import { makeGameId } from "./ids";
import { getCurrentSchoolContactCount } from "./historyArchive";
import { getCareer } from "./career";
import { getReservedLegendaryProfileIds } from "./legendaryAvailability";
import { appendItems } from "./replaceById";
import { nextRandom } from "./random";
import { advanceRandomSeed, rollAthleteBaseStats } from "./athleteStats";
import type {
  Contact,
  GameState,
  LegendaryCollaboratorProgress,
  PersonRarity,
  RetainedLegendaryProgress,
  SecretLegendaryId,
  SpecialCollaboratorId,
} from "./types";

export type AcquiredContactSource = "sparring" | "event" | "social" | "collaborator" | "tournament";
export type ForcedContactRarity = "ultra-rare" | "legendary";

export const ANDREA_SIMONAZZI_ID: SpecialCollaboratorId = "andrea-simonazzi";
export const ANDREA_SIMONAZZI_PROFILE = SPECIAL_COLLABORATORS.find(
  (profile) => profile.id === ANDREA_SIMONAZZI_ID,
)!;

export function getLegendaryAppearanceChance(): number {
  return PERSON_RARITIES.legendary.queueAppearanceChance;
}

/** Contacts still on their way to the school, or enrolled. */
const PIPELINE_STATUSES: ReadonlySet<Contact["status"]> = new Set([
  "available", "writing", "invited", "trialScheduled", "enrolled",
]);

/**
 * Spinta verso il Consiglio (10/10, first school only, for the tutorial): from
 * the first Torneo Scolastico, every month without 8 collaborators adds 5% to
 * the Ultra Raro appearance, with no cap. The bonus tapers to zero at 12
 * Ultra Rari or Leggendari waiting for the email, in a trial or
 * enrolled. It keeps growing behind and comes back if
 * some of them are lost. `extraPipeline` counts those met in the same batch.
 */
export function getCouncilBoost(
  state: Pick<GameState, "network" | "tournaments" | "school" | "collaborators" | "contacts">,
  extraPipeline = 0,
): number {
  const startMonth = state.tournaments.firstSchoolTournamentMonth;
  if (state.network.schoolCount > 0 || startMonth === undefined ||
      state.collaborators.length >= GAME_CONFIG.collaboratorAggregateUnlockCount) return 0;
  const steps = Math.floor((state.school.currentMonth - startMonth) / GAME_CONFIG.councilBoostMonthsPerStep);
  if (steps <= 0) return 0;
  let pipeline = extraPipeline;
  for (const contact of state.contacts) {
    if ((contact.rarity === "ultra-rare" || contact.rarity === "legendary") &&
      PIPELINE_STATUSES.has(contact.status)) pipeline += 1;
  }
  return steps * GAME_CONFIG.councilBoostPerStep * Math.max(0, 1 - pipeline / GAME_CONFIG.councilCandidateTarget);
}

/** Leggendari enrolled, waiting for the email or in a trial (a failed trial frees the slot). */
export function getPipelineLegendaryCount(state: Pick<GameState, "contacts">): number {
  const ids = new Set<string>();
  for (const contact of state.contacts) {
    if (contact.specialProfileId && PIPELINE_STATUSES.has(contact.status)) ids.add(contact.specialProfileId);
  }
  return ids.size;
}

/**
 * Leggendari in squadra (09/10, 75% dal 10/10): every Leggendario of this
 * school beyond the first takes 75% off the chance of meeting the others. In
 * the contacts it counts those enrolled, waiting for the email or in a trial
 * (`rosterCount`); in tournaments (Secret) the enrolled ones. The career Reputation softens it in a
 * straight line and cancels it at 25 points; from 25 to 50 the base rises to
 * double, then stays there.
 */
export function getLegendaryEncounterMultiplier(
  state: Pick<GameState, "legendaryCollaborators" | "statistics">,
  rosterCount = state.legendaryCollaborators.enrolledProfileIds.length,
): number {
  const extra = Math.max(0, rosterCount - 1);
  const reputation = getCareer(state).reputationEarned;
  const neutral = GAME_CONFIG.legendaryMalusReputationNeutral;
  const bonusSpan = GAME_CONFIG.legendaryBonusReputationMax - neutral;
  const mitigation = Math.min(reputation, neutral) / neutral;
  const bonus = Math.min(Math.max(0, reputation - neutral), bonusSpan) / bonusSpan;
  return GAME_CONFIG.legendaryRosterMalus ** (extra * (1 - mitigation)) * (1 + bonus);
}

/**
 * Ultra Rari get scarcer as the team grows: 5,5% up to the Consiglio (8
 * collaborators), then down in a straight line to 1,1% at 100 collaborators
 * (Leggendari included), then flat. Starting at 8 keeps the first National
 * title within its target time.
 */
export function getUltraRareAppearanceChance(collaboratorCount: number): number {
  const base = PERSON_RARITIES["ultra-rare"].queueAppearanceChance;
  const floor = GAME_CONFIG.ultraRareMinimumAppearanceChance;
  const start = GAME_CONFIG.ultraRareDeclineStartCollaborators;
  const progress = Math.min(
    1,
    Math.max(0, collaboratorCount - start) / (GAME_CONFIG.ultraRareFloorCollaborators - start),
  );
  return base - (base - floor) * progress;
}

// Quote condizionate: prima si escludono i Leggendari, poi gli Ultra Rari.
export function getOrdinaryRarityChances(collaboratorCount: number, ultraRareBonus = 0) {
  const { rare, common, legendary } = PERSON_RARITIES;
  return {
    ultraRare: (getUltraRareAppearanceChance(collaboratorCount) + ultraRareBonus) /
      (1 - legendary.queueAppearanceChance),
    rareShare: rare.queueAppearanceChance / (rare.queueAppearanceChance + common.queueAppearanceChance),
  };
}

function chooseOrdinaryRarity(
  seed: number,
  collaboratorCount: number,
  ultraRareBonus = 0,
): { rarity: Exclude<PersonRarity, "legendary">; nextSeed: number } {
  const [rarityRoll, nextSeed] = nextRandom(seed);
  const { ultraRare, rareShare } = getOrdinaryRarityChances(collaboratorCount, ultraRareBonus);
  const rareThreshold = ultraRare + (1 - ultraRare) * rareShare;
  return {
    rarity: rarityRoll < ultraRare
      ? "ultra-rare"
      : rarityRoll < rareThreshold
        ? "rare"
        : "common",
    nextSeed,
  };
}

function chooseEarlyRarity(seed: number): {
  rarity: Extract<PersonRarity, "common">;
  nextSeed: number;
} {
  const [, nextSeed] = nextRandom(seed);
  return {
    rarity: "common",
    nextSeed,
  };
}

type LegendaryCandidate = Pick<SpecialCollaboratorProfile, "id" | "firstName" | "lastName">;

/**
 * Secret legendaries recruited in an earlier school (their progress is kept)
 * join the ordinary legendaries: met at random, no tournament or trial rules.
 */
function getUnlockedSecretLegendaries(progress: LegendaryCollaboratorProgress): LegendaryCandidate[] {
  return SECRET_LEGENDARY_IDS
    .filter((id) => progress.retainedProgress[id] &&
      (SECRET_LEGENDARIES[id] as SecretLegendaryProfile).recruitment !== "never")
    .map((id) => ({ id, firstName: SECRET_LEGENDARIES[id].firstName, lastName: SECRET_LEGENDARIES[id].lastName }));
}

/**
 * What a Leggendario brings back when met again. A Leggendario Segreto met in the
 * ordinary queue starts from zero like any other: only its natural Arena/Stile.
 * Forms and the rest come only when it is won in a tournament (`secretLegendaryRoster`).
 */
export function getRetainedLegendaryProgress(
  progress: LegendaryCollaboratorProgress,
  id: SpecialCollaboratorId,
): Partial<RetainedLegendaryProgress> | undefined {
  const retained = progress.retainedProgress[id];
  if (!retained || !(id in SECRET_LEGENDARIES)) return retained;
  return { arenaBase: retained.arenaBase, styleBase: retained.styleBase };
}

function secretLegendaryFields(profile: LegendaryCandidate | undefined) {
  return profile && profile.id in SECRET_LEGENDARIES
    ? { secretLegendaryId: profile.id as SecretLegendaryId }
    : {};
}

function chooseLegendaryProfile(
  seed: number,
  reservedProfileIds: ReadonlySet<SpecialCollaboratorId>,
  progress: LegendaryCollaboratorProgress,
  guaranteed = false,
  /** Leggende in visita (Network delle Onde). */
  chanceMultiplier = 1,
) {
  const [appearanceRoll, seedAfterAppearance] = nextRandom(seed);
  if (!guaranteed && appearanceRoll >= getLegendaryAppearanceChance() * chanceMultiplier) {
    return { profile: undefined, legendaryRolled: false, nextSeed: seedAfterAppearance };
  }
  const candidates: LegendaryCandidate[] = [
    ...SPECIAL_COLLABORATORS,
    ...getUnlockedSecretLegendaries(progress),
  ].filter((profile) => !reservedProfileIds.has(profile.id));
  if (candidates.length === 0) {
    return { profile: undefined, legendaryRolled: true, nextSeed: seedAfterAppearance };
  }
  if (candidates.length === 1) {
    return { profile: candidates[0], legendaryRolled: true, nextSeed: seedAfterAppearance };
  }
  const [profileRoll, nextSeed] = nextRandom(seedAfterAppearance);
  return {
    profile: candidates[Math.min(candidates.length - 1, Math.floor(profileRoll * candidates.length))],
    legendaryRolled: true,
    nextSeed,
  };
}

export function addLegendaryEncounter(
  progress: LegendaryCollaboratorProgress,
  profileId: SpecialCollaboratorId,
): LegendaryCollaboratorProgress {
  if (progress.encounteredProfileIds.includes(profileId)) return progress;
  return {
    ...progress,
    encounteredProfileIds: [...progress.encounteredProfileIds, profileId],
  };
}

/** A Leggendario joins the current school: enrolled now, one more enrollment in the save (4.2). */
export function addLegendaryEnrollment(
  progress: LegendaryCollaboratorProgress,
  profileId: SpecialCollaboratorId,
): LegendaryCollaboratorProgress {
  if (progress.enrolledProfileIds.includes(profileId)) return progress;
  return {
    ...progress,
    enrolledProfileIds: [...progress.enrolledProfileIds, profileId],
    enrollmentCounts: {
      ...progress.enrollmentCounts,
      [profileId]: (progress.enrollmentCounts?.[profileId] ?? 0) + 1,
    },
  };
}

export function addLegendaryEncounters(
  progress: LegendaryCollaboratorProgress,
  contacts: Contact[],
): LegendaryCollaboratorProgress {
  let nextProgress = progress;
  for (const contact of contacts) {
    if (contact.specialProfileId) {
      nextProgress = addLegendaryEncounter(nextProgress, contact.specialProfileId);
    }
  }
  return nextProgress;
}

export function createInitialContacts(
  now: number,
  includeAndrea: boolean,
  seed: number,
  existingProgress: LegendaryCollaboratorProgress,
): { contacts: Contact[]; nextSeed: number; progress: LegendaryCollaboratorProgress } {
  let nextSeed = seed;
  let progress = existingProgress;
  const reservedProfileIds = new Set<SpecialCollaboratorId>([
    ...progress.enrolledProfileIds,
  ]);
  const contacts = Array.from({ length: GAME_CONFIG.initialContacts }, (_, index) => {
    const queuePosition = index + 1;
    const advancedRaritiesUnlocked =
      !includeAndrea || queuePosition > GAME_CONFIG.guaranteedAndreaContactPosition;
    let legendaryRolled = includeAndrea &&
      queuePosition === GAME_CONFIG.guaranteedAndreaContactPosition;
    let legendaryProfile: LegendaryCandidate | undefined = includeAndrea &&
      queuePosition === GAME_CONFIG.guaranteedAndreaContactPosition &&
      !reservedProfileIds.has(ANDREA_SIMONAZZI_ID)
      ? ANDREA_SIMONAZZI_PROFILE
      : undefined;
    if (!legendaryProfile && advancedRaritiesUnlocked) {
      const selected = chooseLegendaryProfile(nextSeed, reservedProfileIds, progress);
      legendaryProfile = selected.profile;
      legendaryRolled = selected.legendaryRolled;
      nextSeed = selected.nextSeed;
    }
    if (legendaryProfile) {
      progress = addLegendaryEncounter(progress, legendaryProfile.id);
      reservedProfileIds.add(legendaryProfile.id);
    }
    const ordinary = legendaryProfile
      ? undefined
      : legendaryRolled
        ? { rarity: "ultra-rare" as const, nextSeed }
      : advancedRaritiesUnlocked
        ? chooseOrdinaryRarity(nextSeed, 0)
        : chooseEarlyRarity(nextSeed);
    if (ordinary) nextSeed = ordinary.nextSeed;
    const generated = createRandomProspect(nextSeed, legendaryProfile);
    const { firstName, lastName } = generated;
    const email = legendaryProfile
      ? createLegendaryEmailAddress(firstName, lastName)
      : generated.email;
    nextSeed = advanceRandomSeed(nextSeed, 3);
    const rarity = legendaryProfile ? "legendary" as const : ordinary!.rarity;
    // ponytail: the five initial contacts of a school roll without Genetica.
    const athleteStats = rollAthleteBaseStats(nextSeed, rarity, legendaryProfile?.id);
    nextSeed = athleteStats.nextSeed;
    const retained = legendaryProfile
      ? getRetainedLegendaryProgress(progress, legendaryProfile.id)
      : undefined;
    return {
      id: makeGameId("contact", now, index),
      firstName,
      gender: prospectGender(firstName),
      lastName,
      email,
      source: "tutorial" as const,
      acquiredAt: now,
      status: index === 0 ? "writing" as const : "available" as const,
      rarity,
      specialProfileId: legendaryProfile?.id,
      ...secretLegendaryFields(legendaryProfile),
      forms: [...(retained?.forms ?? [])],
      arenaBase: retained?.arenaBase ?? athleteStats.arena,
      styleBase: retained?.styleBase ?? athleteStats.style,
      tournamentExperience: retained?.tournamentExperience ?? 0,
      agonistCourseCompletions: retained?.agonistCourseCompletions ?? 0,
      agonistCourseArenaBonus: retained?.agonistCourseArenaBonus ?? 0,
      agonistCourseStyleBonus: retained?.agonistCourseStyleBonus ?? 0,
      lastAgonistCourseYear: retained?.lastAgonistCourseYear,
      formBranchPreferences: [...(retained?.formBranchPreferences ?? [])],
      lastFormTrainingYear: retained?.lastFormTrainingYear,
      formTrainingYearCount: retained?.formTrainingYearCount,
    };
  });
  return { contacts, nextSeed, progress };
}

export function createAcquiredContacts(
  state: GameState,
  count: number,
  source: AcquiredContactSource,
  now: number,
  options?: { forcedRarity?: ForcedContactRarity; firstProfile?: SpecialCollaboratorProfile },
): { contacts: Contact[]; nextSeed: number } {
  // Nobody to create (an event that met no one): nothing below would change (20/10/2026).
  if (!(count >= 1)) return { contacts: [], nextSeed: state.randomSeed };
  let nextSeed = state.randomSeed;
  let progress = state.legendaryCollaborators;
  const reservedProfileIds = getReservedLegendaryProfileIds(state, now);
  // Un incontro mirato non può produrre un doppione o un sostituto casuale.
  if (options?.firstProfile && reservedProfileIds.has(options.firstProfile.id)) {
    return { contacts: [], nextSeed };
  }
  // The ids already taken. A new id carries `now` (makeGameId), so only contacts made
  // at this same instant can clash: one pass with startsWith, no index of everyone.
  const samePrefix = `${makeGameId("contact", now, "")}`;
  const takenIds = new Set<string>();
  for (const contact of state.contacts) if (contact.id.startsWith(samePrefix)) takenIds.add(contact.id);
  // Con molte visite di Legend il totale di carriera può non avanzare più di 1.
  // L'istante nell'id permette di ripartire da zero senza collisioni.
  let nextSequence = Number.isSafeInteger(state.statistics.contactsAcquired + count + takenIds.size)
    ? state.statistics.contactsAcquired
    : 0;
  const currentSchoolContactCount = getCurrentSchoolContactCount(state);
  const legendsVisitMultiplier = 1 + getUpgradeEffectTotal(state.upgrades, "legendaryAppearanceBonus");
  let pipelineLegendaries = getPipelineLegendaryCount(state);
  let addedPipeline = 0;
  const geneticsMultiplier = getAthleteGeneticsMultiplier(state);
  const baseBonus = getAthleteBaseBonus(state);
  const contacts = Array.from({ length: count }, (_, index) => {
    const queuePosition = currentSchoolContactCount + index + 1;
    const isInitialSchool = state.network.schoolCount === 0;
    const advancedRaritiesUnlocked =
      !isInitialSchool || queuePosition > GAME_CONFIG.guaranteedAndreaContactPosition;
    const isGuaranteedAndreaPosition = queuePosition ===
      GAME_CONFIG.guaranteedAndreaContactPosition && isInitialSchool;
    const guaranteedProfile = index === 0 && options?.firstProfile
      ? options.firstProfile
      : isGuaranteedAndreaPosition && !reservedProfileIds.has(ANDREA_SIMONAZZI_ID)
        ? ANDREA_SIMONAZZI_PROFILE
        : undefined;
    const selected = guaranteedProfile
      ? {
          profile: guaranteedProfile,
          legendaryRolled: true,
          nextSeed,
        }
      : options?.forcedRarity === "legendary"
        ? chooseLegendaryProfile(nextSeed, reservedProfileIds, progress, true)
      : isGuaranteedAndreaPosition
        ? { profile: undefined, legendaryRolled: true, nextSeed }
      : advancedRaritiesUnlocked
        ? chooseLegendaryProfile(
          nextSeed,
          reservedProfileIds,
          progress,
          false,
          legendsVisitMultiplier * getLegendaryEncounterMultiplier(state, pipelineLegendaries),
        )
        : { profile: undefined, legendaryRolled: false, nextSeed };
    const specialProfile = selected.profile;
    const returningContact = specialProfile
      ? state.contacts.find((contact) =>
          (contact.status === "departed" || contact.status === "lost") &&
          contact.specialProfileId === specialProfile.id
        )
      : undefined;
    nextSeed = selected.nextSeed;
    if (specialProfile) {
      pipelineLegendaries += 1;
      progress = addLegendaryEncounter(progress, specialProfile.id);
      reservedProfileIds.add(specialProfile.id);
    }
    const ordinary = specialProfile
      ? undefined
      : options?.forcedRarity === "ultra-rare"
        ? { rarity: "ultra-rare" as const, nextSeed }
      : selected.legendaryRolled
        ? { rarity: "ultra-rare" as const, nextSeed }
      : advancedRaritiesUnlocked
        ? chooseOrdinaryRarity(nextSeed, state.collaborators.length, getCouncilBoost(state, addedPipeline))
        : chooseEarlyRarity(nextSeed);
    if (ordinary) nextSeed = ordinary.nextSeed;
    if (specialProfile || ordinary?.rarity === "ultra-rare") addedPipeline += 1;
    const generated = createRandomProspect(nextSeed, specialProfile);
    const { firstName, lastName } = generated;
    const email = specialProfile
      ? createLegendaryEmailAddress(firstName, lastName)
      : generated.email;
    nextSeed = advanceRandomSeed(nextSeed, 3);
    const rolledRarity = specialProfile
      ? "legendary" as const
      : ordinary!.rarity;
    const rarity = rolledRarity;
    const athleteStats = rollAthleteBaseStats(nextSeed, rarity, specialProfile?.id, geneticsMultiplier, baseBonus);
    nextSeed = athleteStats.nextSeed;
    const retained = specialProfile
      ? getRetainedLegendaryProgress(progress, specialProfile.id)
      : undefined;
    let id = returningContact?.id ?? makeGameId("contact", now, `acquired-${nextSequence}`);
    while (!returningContact && takenIds.has(id)) {
      nextSequence += 1;
      id = makeGameId("contact", now, `acquired-${nextSequence}`);
    }
    takenIds.add(id);
    nextSequence += 1;
    return {
      ...returningContact,
      id,
      firstName: returningContact?.firstName ?? firstName,
      gender: returningContact?.gender ?? prospectGender(returningContact?.firstName ?? firstName),
      lastName: returningContact?.lastName ?? lastName,
      email: specialProfile ? email : returningContact?.email ?? email,
      source,
      acquiredAt: now,
      status: "available" as const,
      rarity,
      specialProfileId: specialProfile?.id,
      ...secretLegendaryFields(specialProfile),
      forms: [...(retained?.forms ?? returningContact?.forms ?? [])],
      arenaBase: retained?.arenaBase ?? returningContact?.arenaBase ?? athleteStats.arena,
      styleBase: retained?.styleBase ?? returningContact?.styleBase ?? athleteStats.style,
      tournamentExperience:
        retained?.tournamentExperience ?? returningContact?.tournamentExperience ?? 0,
      agonistCourseCompletions:
        retained?.agonistCourseCompletions ?? returningContact?.agonistCourseCompletions ?? 0,
      agonistCourseArenaBonus:
        retained?.agonistCourseArenaBonus ?? returningContact?.agonistCourseArenaBonus ?? 0,
      agonistCourseStyleBonus:
        retained?.agonistCourseStyleBonus ?? returningContact?.agonistCourseStyleBonus ?? 0,
      lastAgonistCourseYear:
        retained?.lastAgonistCourseYear ?? returningContact?.lastAgonistCourseYear,
      formBranchPreferences: [...(retained?.formBranchPreferences ?? [])],
      lastFormTrainingYear: retained?.lastFormTrainingYear,
      formTrainingYearCount: retained?.formTrainingYearCount,
      training: undefined,
      enrolledMonth: undefined,
    };
  });
  return { contacts, nextSeed };
}

export function mergeAcquiredContacts(
  existingContacts: Contact[],
  acquiredContacts: Contact[],
): Contact[] {
  if (acquiredContacts.length === 0) return existingContacts;
  const acquiredById = new Map(acquiredContacts.map((contact) => [contact.id, contact]));
  // Usually all new: append, without copying everyone through the map (20/10/2026).
  if (!existingContacts.some((contact) => acquiredById.has(contact.id))) {
    return appendItems(existingContacts, acquiredContacts);
  }
  const existingIds = new Set(existingContacts.map((contact) => contact.id));
  return [
    ...existingContacts.map((contact) => acquiredById.get(contact.id) ?? contact),
    ...acquiredContacts.filter((contact) => !existingIds.has(contact.id)),
  ];
}

/** Turns a pooled contact back into an available contact (Fase 7.4). */
export function materializePooledContact(
  state: GameState,
  now: number,
): { state: GameState; contact: Contact } | undefined {
  const pool = state.availableContactPool ?? [];
  const total = pool.reduce((sum, entry) => sum + entry.count, 0);
  if (total === 0) return undefined;
  // Drawn in proportion to the counters, so rarities keep their odds.
  const [roll, afterRoll] = nextRandom(state.randomSeed);
  let target = Math.floor(roll * total);
  const entryIndex = pool.findIndex((entry) => (target -= entry.count) < 0);
  const entry = pool[entryIndex];
  const { firstName, lastName, email } = createRandomProspect(afterRoll);
  const stats = rollAthleteBaseStats(advanceRandomSeed(afterRoll, 3), entry.rarity, undefined, getAthleteGeneticsMultiplier(state), getAthleteBaseBonus(state));
  let suffix = state.contacts.length;
  // A scan without building a Set: this runs once per email written.
  const isTaken = (id: string) => state.contacts.some((contact) => contact.id === id);
  while (isTaken(makeGameId("contact", now, `pool-${suffix}`))) suffix += 1;
  const contact: Contact = {
    id: makeGameId("contact", now, `pool-${suffix}`),
    firstName,
    gender: prospectGender(firstName),
    lastName,
    email,
    source: entry.source,
    acquiredAt: now,
    status: "available",
    rarity: entry.rarity,
    forms: [],
    arenaBase: stats.arena,
    styleBase: stats.style,
    tournamentExperience: 0,
    agonistCourseCompletions: 0,
    agonistCourseArenaBonus: 0,
    agonistCourseStyleBonus: 0,
    formBranchPreferences: [],
  };
  const remaining = pool.flatMap((candidate, index) =>
    index !== entryIndex
      ? [candidate]
      : candidate.count > 1 ? [{ ...candidate, count: candidate.count - 1 }] : []);
  return {
    contact,
    state: {
      ...state,
      randomSeed: stats.nextSeed,
      contacts: [...state.contacts, contact],
      availableContactPool: remaining.length > 0 ? remaining : undefined,
    },
  };
}
