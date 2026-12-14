import { getFormBonusMultiplier } from "./reputation";
import { PROSPECT_FIRST_NAMES, PROSPECT_LAST_NAMES } from "../content/prospectDirectory";
import { getLegendaryEncounterMultiplier } from "./contacts";
import {
  SECRET_LEGENDARIES,
  SECRET_LEGENDARY_APPEARANCE_CHANCE,
  SECOND_SECRET_LEGENDARY_APPEARANCE_CHANCE,
  getChroniclesLegendaryIds,
  getSecretLegendaryExperience,
  getSecretLegendaryForms,
  getSecretLegendaryIdsForTournament,
  type SecretLegendaryProfile,
} from "../content/secretLegendaries";
import { getNpcSchoolPool } from "../content/tournamentSchools";
import {
  TOURNAMENT_DEFINITIONS,
  getNextTournamentLevel,
  getTournamentReward,
  type TournamentNpcProfile,
  type TournamentTier,
} from "../content/tournaments";
import { isCourseXUnlocked } from "../content/upgrades";
import {
  getAthleteTournamentStats,
  getAthleteWeapon,
  getFormStatBonuses,
  getNumericFormCount,
  getPreparation,
  hasCompletedFormOne,
  RARITY_BASE_RANGE,
} from "./athleteStats";
import { nextRandom } from "./random";
import {
  countStyleForms,
  getExpressionSpace,
  getNpcStyleForms,
  getStyleJudgeCount,
  judgeStyle,
  rollDisarmedArmonica,
  rollStyleActions,
  type StyleActionInput,
  type StyleActions,
} from "./styleJudging";
import { getCollaboratorsByContactId } from "./runtimeIndexes";
import {
  getQualificationDisciplineSlotCount,
  getQualificationSlotCount,
  type QualificationSlotCount,
} from "./tournamentQualification";
import type {
  FormId,
  Contact,
  GameState,
  SecretLegendaryId,
  TournamentDiscipline,
  TournamentGroupStanding,
  TournamentLevel,
  TournamentMatch,
  TournamentParticipant,
  TournamentQualifier,
  TournamentResult,
  SchoolTournamentPreliminary,
} from "./types";

export const ARENA_DECISIVENESS = 18;
const MINIMUM_ASSAULT_CHANCE = 0.001;
const MAXIMUM_ASSAULT_CHANCE = 0.999;
const SCHOOL_MAX_GROUP_COUNT = 8;
const PREFERRED_MAX_GROUP_SIZE = 8;
export const SCHOOL_TOURNAMENT_FIELD_SIZE = SCHOOL_MAX_GROUP_COUNT * PREFERRED_MAX_GROUP_SIZE;
const GROUP_QUALIFIER_LIMIT = 4;
const MAX_KNOCKOUT_PARTICIPANTS = SCHOOL_MAX_GROUP_COUNT * GROUP_QUALIFIER_LIMIT;
type ScheduledExternalTournamentLevel = Exclude<TournamentLevel, "school" | "chronicles">;

interface RandomCursor {
  seed: number;
  // ponytail: Style context travels with the cursor because every match already receives it.
  styleLevel?: TournamentLevel;
  /** Hidden multiplier on the school's athletes, only inside the matches (see `simulateWithoutSchoolTitle`). */
  ownedHandicap?: number;
}

interface MutableStanding {
  participantId: string;
  groupIndex: number;
  wins: number;
  assaultPoints: number;
  styleTotal: number;
  styleCount: number;
  draw: number;
}

interface SimulatedTournament {
  result: TournamentResult;
  nextSeed: number;
}

export interface TournamentSimulationOptions {
  vacantQualificationContactIds?: readonly string[];
  ownedHandicap?: number;
}

function roll(cursor: RandomCursor): number {
  const [value, nextSeed] = nextRandom(cursor.seed);
  cursor.seed = nextSeed;
  return value;
}

function integer(cursor: RandomCursor, minimum: number, maximum: number): number {
  return minimum + Math.floor(roll(cursor) * (maximum - minimum + 1));
}

function weighted<T>(cursor: RandomCursor, entries: readonly (readonly [T, number])[]): T {
  let value = roll(cursor);
  for (const [entry, weight] of entries) {
    value -= weight;
    if (value <= 0) return entry;
  }
  return entries[entries.length - 1][0];
}

function shuffle<T>(cursor: RandomCursor, values: readonly T[]): T[] {
  const result = [...values];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const target = Math.floor(roll(cursor) * (index + 1));
    [result[index], result[target]] = [result[target], result[index]];
  }
  return result;
}

function triangularCondition(cursor: RandomCursor): number {
  return (0.7 + roll(cursor) * 0.6 + (0.7 + roll(cursor) * 0.6)) / 2;
}

function conditionMultiplier(condition: number): number {
  return 0.7 + 0.3 * condition;
}

function encounterMultiplier(cursor: RandomCursor): number {
  return 0.7 + 0.3 * (0.95 + roll(cursor) * 0.1);
}

function clamp(value: number, minimum: number, maximum: number): number {
  return Math.min(maximum, Math.max(minimum, value));
}

function participantName(participant: TournamentParticipant): string {
  return `${participant.firstName} ${participant.lastName}`;
}

function createOwnedParticipants(
  state: GameState,
  contacts: readonly Contact[],
  cursor: RandomCursor,
): TournamentParticipant[] {
  const collaboratorsByContactId = new Map(
    state.collaborators.map((collaborator) => [collaborator.contactId, collaborator]),
  );
  return contacts.map((contact) => {
    const collaborator = collaboratorsByContactId.get(contact.id);
    const forms = collaborator?.forms ?? contact.forms;
    const stats = getAthleteTournamentStats(contact, forms, isCourseXUnlocked(state.upgrades), collaborator, getFormBonusMultiplier(state));
    return {
      id: `owned-${contact.id}`,
      ownedContactId: contact.id,
      secretLegendaryId: contact.secretLegendaryId,
      firstName: contact.firstName,
      lastName: contact.lastName,
      schoolName: state.school.name,
      city: state.school.city,
      rarity: contact.secretLegendaryId ? "secret-legendary" : contact.rarity,
      numericForms: stats.numericForms,
      knownFormIds: [...forms],
      weapon: stats.weapon,
      experience: stats.tournamentExperience,
      arenaBase: stats.base.arena,
      styleBase: stats.base.style,
      arenaPreparation: stats.arena,
      stylePreparation: stats.style,
      condition: triangularCondition(cursor),
    };
  });
}

export interface SchoolTournamentSelection {
  selectedContacts: Contact[];
  preliminary?: SchoolTournamentPreliminary;
}

/** How the school rates its own athletes: Corso X once unlocked, Formazione (Reputation). */
export interface OwnedAthleteRating {
  courseXUnlocked: boolean;
  formBonusMultiplier: number;
}

export function getOwnedAthleteRating(state: Pick<GameState, "upgrades" | "network">): OwnedAthleteRating {
  return {
    courseXUnlocked: isCourseXUnlocked(state.upgrades),
    formBonusMultiplier: getFormBonusMultiplier(state),
  };
}

export function selectSchoolTournamentEntrantsFromRoster(
  contacts: readonly Contact[],
  collaborators: GameState["collaborators"],
  // 15/10/2026: the preliminaries ranked without Corso X and Formazione, the tournament with them.
  rating: OwnedAthleteRating = { courseXUnlocked: false, formBonusMultiplier: 1 },
): SchoolTournamentSelection {
  const eligibleContacts = getEligibleSchoolContactsFromRoster(contacts, collaborators);
  if (eligibleContacts.length <= SCHOOL_TOURNAMENT_FIELD_SIZE) {
    return { selectedContacts: eligibleContacts };
  }

  const collaboratorsByContactId = getCollaboratorsByContactId(collaborators);
  const ranked = eligibleContacts.map((contact, rosterIndex) => {
    const collaborator = collaboratorsByContactId.get(contact.id);
    const forms = collaborator?.forms ?? contact.forms;
    return {
      contact,
      rosterIndex,
      stats: getAthleteTournamentStats(
        contact,
        forms,
        rating.courseXUnlocked,
        collaborator,
        rating.formBonusMultiplier,
      ),
    };
  });
  const compareBy =
    (primary: "arena" | "style", secondary: "arena" | "style") =>
    (left: (typeof ranked)[number], right: (typeof ranked)[number]) =>
      right.stats[primary] - left.stats[primary] ||
      right.stats[secondary] - left.stats[secondary] ||
      left.rosterIndex - right.rosterIndex;

  const arenaSlotCount = SCHOOL_TOURNAMENT_FIELD_SIZE / 2;
  const arenaSelectedContactIds = [...ranked]
    .sort(compareBy("arena", "style"))
    .slice(0, arenaSlotCount)
    .map((entry) => entry.contact.id);
  const selectedIds = new Set(arenaSelectedContactIds);
  const styleSelectedContactIds: string[] = [];
  for (const entry of [...ranked].sort(compareBy("style", "arena"))) {
    if (selectedIds.has(entry.contact.id)) continue;
    selectedIds.add(entry.contact.id);
    styleSelectedContactIds.push(entry.contact.id);
    if (selectedIds.size === SCHOOL_TOURNAMENT_FIELD_SIZE) break;
  }
  const selectedContacts = eligibleContacts.filter((contact) => selectedIds.has(contact.id));
  return {
    selectedContacts,
    preliminary: {
      eligibleCount: eligibleContacts.length,
      selectedContactIds: selectedContacts.map((contact) => contact.id),
      arenaSelectedContactIds,
      styleSelectedContactIds,
    },
  };
}

export function selectSchoolTournamentEntrants(state: GameState): SchoolTournamentSelection {
  return selectSchoolTournamentEntrantsFromRoster(
    state.contacts,
    state.collaborators,
    getOwnedAthleteRating(state),
  );
}

function createNpcCandidate(
  level: ScheduledExternalTournamentLevel,
  profile: TournamentNpcProfile,
  discipline: TournamentDiscipline,
  cursor: RandomCursor,
  sequence: number,
): TournamentParticipant {
  const rarity = weighted(cursor, profile.rarityWeights);
  // Forme del livello (07/10): Accademico 4, Nazionale 5, Champion's 6 Forme numeriche.
  const numericForms = NPC_NUMERIC_FORMS[level];
  const experience = integer(cursor, profile.experienceRange[0], profile.experienceRange[1]);
  const [minimum, maximum] = RARITY_BASE_RANGE[rarity];
  const arenaBase = integer(cursor, minimum, maximum);
  const styleBase = integer(cursor, minimum, maximum);
  const firstName = PROSPECT_FIRST_NAMES[integer(cursor, 0, PROSPECT_FIRST_NAMES.length - 1)];
  const lastName = PROSPECT_LAST_NAMES[integer(cursor, 0, PROSPECT_LAST_NAMES.length - 1)];
  const schools = getNpcSchoolPool(level);
  const school = schools[integer(cursor, 0, schools.length - 1)];
  const id = `npc-${level}-${sequence}-${cursor.seed >>> 0}`;
  const forms = getNpcStyleForms(id, numericForms);
  const formBonus = getFormStatBonuses(forms);
  return {
    id,
    schoolId: school.id,
    firstName,
    lastName,
    schoolName: school.name,
    city: school.city,
    rarity,
    numericForms,
    experience,
    arenaBase,
    styleBase,
    weapon: getAthleteWeapon(forms),
    arenaPreparation: getPreparation(arenaBase, formBonus.arena, experience),
    stylePreparation: getPreparation(styleBase, formBonus.style, experience),
    condition: triangularCondition(cursor),
    qualificationDiscipline: discipline,
  };
}

function createNpcInTier(
  level: ScheduledExternalTournamentLevel,
  profile: TournamentNpcProfile,
  tier: TournamentTier,
  discipline: TournamentDiscipline,
  cursor: RandomCursor,
  sequence: number,
): TournamentParticipant {
  let closest: TournamentParticipant | undefined;
  let closestDistance = Infinity;
  const midpoint = (tier.minimum + tier.maximum) / 2;
  for (let attempt = 0; attempt < 2_000; attempt += 1) {
    const candidate = createNpcCandidate(level, profile, discipline, cursor, sequence + attempt);
    const preparation =
      discipline === "arena" ? candidate.arenaPreparation : candidate.stylePreparation;
    if (preparation >= tier.minimum && preparation <= tier.maximum) return candidate;
    const distance = Math.abs(preparation - midpoint);
    if (distance < closestDistance) {
      closest = candidate;
      closestDistance = distance;
    }
  }
  return closest!;
}

function allocateTierSlots(npcCount: number, tiers: readonly TournamentTier[]): number[] {
  if (npcCount <= 0) return tiers.map(() => 0);
  const baseTotal = tiers.reduce((total, tier) => total + tier.baseSlots, 0);
  const exact = tiers.map((tier) => (npcCount * tier.baseSlots) / baseTotal);
  const slots = exact.map(Math.floor);
  const remaining = npcCount - slots.reduce((total, value) => total + value, 0);
  const priorities = exact
    .map((value, index) => ({ index, remainder: value - Math.floor(value) }))
    .sort((a, b) => b.remainder - a.remainder);
  for (let index = 0; index < remaining; index += 1) slots[priorities[index].index] += 1;
  if (npcCount >= 2 && slots[slots.length - 1] < 2) {
    const needed = 2 - slots[slots.length - 1];
    slots[slots.length - 1] += needed;
    for (let index = 0; index < needed; index += 1) {
      const donor = slots.findIndex(
        (value, tierIndex) => tierIndex < slots.length - 1 && value > 0,
      );
      if (donor >= 0) slots[donor] -= 1;
    }
  }
  return slots;
}

const NPC_NUMERIC_FORMS: Record<ScheduledExternalTournamentLevel, number> = {
  academy: 4,
  national: 5,
  champions: 6,
};

/**
 * A Secret Legendary as an opponent (07/10): the designer's tournament values
 * as they are, the Forms of their level and their own school.
 */
function createSecretParticipant(
  id: SecretLegendaryId,
  cursor: RandomCursor,
): TournamentParticipant {
  const profile: SecretLegendaryProfile = SECRET_LEGENDARIES[id];
  const forms = getSecretLegendaryForms(id);
  const experience = getSecretLegendaryExperience(id);
  const [arena, style] = profile.tournament;
  const bases = basesFromPreparation(arena, style, forms, experience);
  return {
    id: `secret-${id}`,
    secretLegendaryId: id,
    firstName: profile.firstName,
    lastName: profile.lastName,
    schoolName: profile.school.name,
    city: profile.school.city,
    rarity: "secret-legendary",
    numericForms: getNumericFormCount(forms),
    knownFormIds: forms,
    experience,
    arenaBase: bases.arena,
    styleBase: bases.style,
    weapon: getAthleteWeapon(forms),
    arenaPreparation: arena,
    stylePreparation: style,
    condition: triangularCondition(cursor),
    qualificationDiscipline: profile.specialty === "style" ? "style" : "arena",
  };
}

/** Base that, with these Forms and this experience, gives the preparation. */
function basesFromPreparation(
  arena: number,
  style: number,
  forms: readonly FormId[],
  experience: number,
): { arena: number; style: number } {
  const bonus = getFormStatBonuses(forms);
  return {
    arena: arena / getPreparation(1, bonus.arena, experience),
    style: style / getPreparation(1, bonus.style, experience),
  };
}

function insertSecretLegendary(
  state: GameState,
  level: ScheduledExternalTournamentLevel,
  participants: TournamentParticipant[],
  cursor: RandomCursor,
  excludedIds: ReadonlySet<SecretLegendaryId>,
): { participants: TournamentParticipant[]; insertedId?: SecretLegendaryId } {
  const candidates = getSecretLegendaryIdsForTournament(level).filter(
    (id) =>
      state.network.secretLegendaries[id]?.status === "external" &&
      !excludedIds.has(id),
  );
  const replaceableIndexes = participants.flatMap((participant, index) =>
    participant.secretLegendaryId ? [] : [index]
  );
  if (candidates.length === 0 || replaceableIndexes.length === 0) {
    return { participants };
  }
  const id = candidates[integer(cursor, 0, candidates.length - 1)];
  const secret = createSecretParticipant(id, cursor);
  const relevant =
    secret.qualificationDiscipline === "style" ? secret.stylePreparation : secret.arenaPreparation;
  let replacementIndex = replaceableIndexes[0];
  let distance = Infinity;
  replaceableIndexes.forEach((index) => {
    const participant = participants[index];
    const value =
      participant.qualificationDiscipline === "style"
        ? participant.stylePreparation
        : participant.arenaPreparation;
    const candidateDistance = Math.abs(value - relevant);
    if (candidateDistance < distance) {
      replacementIndex = index;
      distance = candidateDistance;
    }
  });
  const result = [...participants];
  result[replacementIndex] = secret;
  return { participants: result, insertedId: id };
}

function maybeInsertSecretLegendaries(
  state: GameState,
  level: ScheduledExternalTournamentLevel,
  participants: TournamentParticipant[],
  cursor: RandomCursor,
): TournamentParticipant[] {
  // Until the first victory the Secret is rarer with every Leggendario in the
  // team (09/10); the second one keeps its flat 20%.
  const firstAppears = state.tournaments.ordinaryVictoryAchieved ||
    roll(cursor) < SECRET_LEGENDARY_APPEARANCE_CHANCE * getLegendaryEncounterMultiplier(state);
  if (!firstAppears) return participants;

  const first = insertSecretLegendary(state, level, participants, cursor, new Set());
  if (
    !first.insertedId ||
    roll(cursor) >= SECOND_SECRET_LEGENDARY_APPEARANCE_CHANCE
  ) {
    return first.participants;
  }
  return insertSecretLegendary(
    state,
    level,
    first.participants,
    cursor,
    new Set([first.insertedId]),
  ).participants;
}

function normalizeNpcFieldToStandard(
  participants: readonly TournamentParticipant[],
  standard: number,
): TournamentParticipant[] {
  if (participants.length === 0) return [];
  const arenaAverage = participants.reduce(
    (total, participant) => total + participant.arenaPreparation,
    0,
  ) / participants.length;
  const styleAverage = participants.reduce(
    (total, participant) => total + participant.stylePreparation,
    0,
  ) / participants.length;

  // The base moves with the preparation: the average of the field is base ×
  // Forms × experience, not a correction on top (decisione del 07/10).
  return participants.map((participant) => ({
    ...participant,
    arenaBase: participant.arenaBase * standard / arenaAverage,
    styleBase: participant.styleBase * standard / styleAverage,
    arenaPreparation: participant.arenaPreparation * standard / arenaAverage,
    stylePreparation: participant.stylePreparation * standard / styleAverage,
  }));
}

function normalizeOrdinaryNpcsToStandard(
  participants: readonly TournamentParticipant[],
  standard: number,
): TournamentParticipant[] {
  const normalizedById = new Map(
    normalizeNpcFieldToStandard(
      participants.filter((participant) => !participant.secretLegendaryId),
      standard,
    ).map((participant) => [participant.id, participant]),
  );
  return participants.map(
    (participant) => normalizedById.get(participant.id) ?? participant,
  );
}

function createNpcParticipants(
  state: GameState,
  level: ScheduledExternalTournamentLevel,
  count: number,
  cursor: RandomCursor,
): TournamentParticipant[] {
  const profile = TOURNAMENT_DEFINITIONS[level].npc!;
  const slots = allocateTierSlots(count, profile.tiers);
  const participants: TournamentParticipant[] = [];
  let sequence = 0;
  profile.tiers.forEach((tier, tierIndex) => {
    for (let index = 0; index < slots[tierIndex]; index += 1) {
      const discipline: TournamentDiscipline = index % 2 === tierIndex % 2 ? "arena" : "style";
      participants.push(createNpcInTier(level, profile, tier, discipline, cursor, sequence));
      sequence += 1;
    }
  });
  const normalizedParticipants = normalizeNpcFieldToStandard(
    participants,
    TOURNAMENT_DEFINITIONS[level].standard,
  );
  const opponents = normalizeOrdinaryNpcsToStandard(
    maybeInsertSecretLegendaries(state, level, normalizedParticipants, cursor),
    TOURNAMENT_DEFINITIONS[level].standard,
  );
  return opponents.map((participant) => {
    if (
      participant.secretLegendaryId ||
      participant.schoolName !== state.school.name ||
      participant.city !== state.school.city
    )
      return participant;
    const replacement = getNpcSchoolPool(level).find(
      (school) => school.name !== state.school.name || school.city !== state.school.city,
    );
    return replacement
      ? {
          ...participant,
          schoolId: replacement.id,
          schoolName: replacement.name,
          city: replacement.city,
        }
      : participant;
  });
}

/** At the Chronicles a Secret Legendary is the same as anywhere else. */
const createChroniclesSecretParticipant = createSecretParticipant;

function createChroniclesNpcParticipants(
  count: number,
  cursor: RandomCursor,
): TournamentParticipant[] {
  return Array.from({ length: count }, (_, sequence) => {
    const arenaPreparation = integer(cursor, 850, 1_150);
    const stylePreparation = integer(cursor, 850, 1_150);
    const id = `npc-chronicles-${sequence}-${cursor.seed >>> 0}`;
    // Every Form, experience 15–20: the base is what gives that preparation.
    const experience = integer(cursor, 15, 20);
    const bases = basesFromPreparation(arenaPreparation, stylePreparation, getNpcStyleForms(id, 7), experience);
    return {
      id,
      firstName: PROSPECT_FIRST_NAMES[integer(cursor, 0, PROSPECT_FIRST_NAMES.length - 1)],
      lastName: PROSPECT_LAST_NAMES[integer(cursor, 0, PROSPECT_LAST_NAMES.length - 1)],
      schoolName: "Chronicles of Ludosport",
      city: "Sede segreta",
      rarity: "legendary" as const,
      // Al Chronicles si conoscono tutte le Forme (decisione del 07/10).
      numericForms: 7,
      experience,
      arenaBase: bases.arena,
      styleBase: bases.style,
      arenaPreparation,
      stylePreparation,
      condition: triangularCondition(cursor),
      qualificationDiscipline: sequence % 2 === 0 ? ("arena" as const) : ("style" as const),
    };
  });
}

function ensureUniqueParticipantNames(
  participants: TournamentParticipant[],
  cursor: RandomCursor,
): TournamentParticipant[] {
  const used = new Set<string>();
  return participants.map((participant) => {
    let candidate = participant;
    let key = participantName(candidate).toLocaleLowerCase("it-IT");
    if (!used.has(key)) {
      used.add(key);
      return candidate;
    }
    if (participant.ownedContactId || participant.secretLegendaryId) return participant;
    for (let attempt = 0; attempt < PROSPECT_LAST_NAMES.length; attempt += 1) {
      const lastName = PROSPECT_LAST_NAMES[integer(cursor, 0, PROSPECT_LAST_NAMES.length - 1)];
      key = `${participant.firstName} ${lastName}`.toLocaleLowerCase("it-IT");
      if (used.has(key)) continue;
      candidate = { ...participant, lastName };
      used.add(key);
      return candidate;
    }
    return candidate;
  });
}

type MatchParticipant = Pick<TournamentParticipant,
  "id" | "ownedContactId" | "arenaPreparation" | "stylePreparation" | "condition" |
  "numericForms" | "knownFormIds" | "weapon" | "experience">;

/** Una finale isolata usa lo stesso sorteggio e la stessa giuria del tabellone Open. */
export function simulateOpenFinal(
  a: Omit<MatchParticipant, "condition">,
  b: Omit<MatchParticipant, "condition">,
  seed: number,
) {
  const cursor: RandomCursor = { seed, styleLevel: "chronicles" };
  const match = simulateMatch(
    { ...a, condition: triangularCondition(cursor) },
    { ...b, condition: triangularCondition(cursor) },
    "final", cursor, 0,
  );
  return { match, nextSeed: cursor.seed };
}

function simulateMatch(
  participantA: MatchParticipant,
  participantB: MatchParticipant,
  stage: TournamentMatch["stage"],
  cursor: RandomCursor,
  matchIndex: number,
  groupIndex?: number,
): TournamentMatch {
  const handicap = (participant: MatchParticipant) =>
    participant.ownedContactId ? cursor.ownedHandicap ?? 1 : 1;
  const poweredA =
    (handicap(participantA) * participantA.arenaPreparation) ** ARENA_DECISIVENESS *
    conditionMultiplier(participantA.condition) *
    encounterMultiplier(cursor);
  const poweredB =
    (handicap(participantB) * participantB.arenaPreparation) ** ARENA_DECISIVENESS *
    conditionMultiplier(participantB.condition) *
    encounterMultiplier(cursor);
  const assaultChanceA = clamp(
    poweredA / (poweredA + poweredB),
    MINIMUM_ASSAULT_CHANCE,
    MAXIMUM_ASSAULT_CHANCE,
  );
  // La finale per il 1° e 2° posto è al meglio dei 5, il resto al meglio dei 3.
  const wins = stage === "final" ? 3 : 2;
  let arenaScoreA = 0;
  let arenaScoreB = 0;
  let assaults = "";
  while (arenaScoreA < wins && arenaScoreB < wins) {
    const side = roll(cursor) < assaultChanceA ? "a" : "b";
    if (side === "a") arenaScoreA += 1;
    else arenaScoreB += 1;
    assaults += side;
  }
  // Stile del giorno, Forme e spazio per esprimersi: uguali per COM, SAPD e voto.
  const styleSide = (participant: MatchParticipant) => {
    const forms = participant.knownFormIds ?? getNpcStyleForms(participant.id, participant.numericForms);
    return {
      forms,
      weapon: participant.weapon ?? getAthleteWeapon(forms),
      style:
        handicap(participant) *
        participant.stylePreparation *
        conditionMultiplier(participant.condition) *
        encounterMultiplier(cursor),
    };
  };
  const sideA = styleSide(participantA);
  const sideB = styleSide(participantB);
  const spaceA = getExpressionSpace(sideA.style, sideB.style, countStyleForms(sideA.forms), countStyleForms(sideB.forms));
  const spaceB = getExpressionSpace(sideB.style, sideA.style, countStyleForms(sideB.forms), countStyleForms(sideA.forms));
  const actionInput = (
    side: typeof sideA,
    opponent: typeof sideA,
    space: number,
    scored: number,
  ): StyleActionInput => ({
    forms: side.forms,
    weapon: side.weapon,
    style: side.style,
    opponentStyle: opponent.style,
    space,
    scored,
    roll: () => roll(cursor),
  });
  const inputA = actionInput(sideA, sideB, spaceA, arenaScoreA);
  const inputB = actionInput(sideB, sideA, spaceB, arenaScoreB);
  let actionsA = rollStyleActions(inputA);
  let actionsB = rollStyleActions(inputB);
  // Chi viene disarmato può rispondere solo con un'Armonica della Forma 1.
  if (actionsB.highlight === "Disarmo") actionsA = rollDisarmedArmonica(actionsA, inputA);
  if (actionsA.highlight === "Disarmo") actionsB = rollDisarmedArmonica(actionsB, inputB);
  const judge = (
    participant: MatchParticipant,
    input: StyleActionInput,
    actions: StyleActions,
    chance: number,
    conceded: number,
  ) =>
    judgeStyle({
      style: input.style,
      opponentStyle: input.opponentStyle,
      space: input.space,
      actions,
      experience: participant.experience,
      condition: participant.condition,
      assaultChance: chance,
      scored: input.scored,
      conceded,
      judges: getStyleJudgeCount(cursor.styleLevel ?? "school", stage),
      roll: () => roll(cursor),
    });
  const styleA = judge(participantA, inputA, actionsA, assaultChanceA, arenaScoreB);
  const styleB = judge(participantB, inputB, actionsB, 1 - assaultChanceA, arenaScoreA);
  const ownedMatch = Boolean(participantA.ownedContactId || participantB.ownedContactId);
  return {
    id: `match-${stage}-${matchIndex}-${cursor.seed >>> 0}`,
    stage,
    groupIndex,
    participantAId: participantA.id,
    participantBId: participantB.id,
    arenaScoreA,
    arenaScoreB,
    styleScoreA: styleA.vote,
    styleScoreB: styleB.vote,
    // «Guarda la finale» compila Servizio per entrambi: lì si tiene anche la scheda dell'esterno.
    ...(stage === "final" && ownedMatch ? { assaults } : {}),
    ...(participantA.ownedContactId || (stage === "final" && ownedMatch) ? { styleDetailA: styleA.detail } : {}),
    ...(participantB.ownedContactId || (stage === "final" && ownedMatch) ? { styleDetailB: styleB.detail } : {}),
    ...(styleA.penalty ? { stylePenaltyA: styleA.penalty } : {}),
    ...(styleB.penalty ? { stylePenaltyB: styleB.penalty } : {}),
    // Più sanzioni sullo stesso cartellino: si salva il numero solo se è più di una.
    ...(styleA.penalties > 1 ? { stylePenaltyCountA: styleA.penalties } : {}),
    ...(styleB.penalties > 1 ? { stylePenaltyCountB: styleB.penalties } : {}),
    winnerId: arenaScoreA === wins ? participantA.id : participantB.id,
  };
}

function getGroupSizes(
  participantCount: number,
  maximumGroupCount = Infinity,
  minimumGroupCount = 1,
): number[] {
  const groupCount = Math.max(
    1,
    Math.min(
      participantCount,
      Math.max(
        minimumGroupCount,
        Math.min(maximumGroupCount, Math.ceil(participantCount / PREFERRED_MAX_GROUP_SIZE)),
      ),
    ),
  );
  const minimumSize = Math.floor(participantCount / groupCount);
  const largerGroups = participantCount % groupCount;
  return Array.from(
    { length: groupCount },
    (_, index) => minimumSize + (index < largerGroups ? 1 : 0),
  );
}

function standingAverage(standing: MutableStanding): number {
  return standing.styleCount > 0 ? standing.styleTotal / standing.styleCount : 0;
}

function compareStandings(a: MutableStanding, b: MutableStanding): number {
  return (
    b.wins - a.wins ||
    b.assaultPoints - a.assaultPoints ||
    standingAverage(b) - standingAverage(a) ||
    b.draw - a.draw
  );
}

function knockoutStage(roundSize: number): TournamentMatch["stage"] {
  if (roundSize >= 64) return "round64";
  if (roundSize >= 32) return "round32";
  if (roundSize >= 16) return "round16";
  if (roundSize >= 8) return "quarterfinal";
  if (roundSize >= 4) return "semifinal";
  return "final";
}

function nextPowerOfTwo(value: number): number {
  let result = 1;
  while (result < value) result *= 2;
  return result;
}

function buildArenaKnockout(
  qualifiers: TournamentParticipant[],
  participantMap: Map<string, TournamentParticipant>,
  cursor: RandomCursor,
  matches: TournamentMatch[],
  styleTotals: Map<string, { total: number; count: number }>,
): { ranking: string[]; semifinalLosers: TournamentParticipant[] } {
  const eliminatedByRound: string[][] = [];
  const bracketSize = nextPowerOfTwo(qualifiers.length);
  const byeCount = bracketSize - qualifiers.length;
  let roundParticipants: TournamentParticipant[];

  const recordStyle = (match: TournamentMatch) => {
    const a = styleTotals.get(match.participantAId)!;
    const b = styleTotals.get(match.participantBId)!;
    a.total += match.styleScoreA;
    a.count += 1;
    b.total += match.styleScoreB;
    b.count += 1;
  };

  if (byeCount > 0) {
    const byeParticipants = qualifiers.slice(0, byeCount);
    const firstRound = shuffle(cursor, qualifiers.slice(byeCount));
    const winners = [...byeParticipants];
    const eliminated: string[] = [];
    for (let index = 0; index < firstRound.length; index += 2) {
      const match = simulateMatch(
        firstRound[index],
        firstRound[index + 1],
        knockoutStage(bracketSize),
        cursor,
        matches.length,
      );
      matches.push(match);
      recordStyle(match);
      winners.push(participantMap.get(match.winnerId)!);
      eliminated.push(
        match.winnerId === firstRound[index].id ? firstRound[index + 1].id : firstRound[index].id,
      );
    }
    eliminatedByRound.push(eliminated);
    roundParticipants = shuffle(cursor, winners);
  } else {
    roundParticipants = shuffle(cursor, qualifiers);
  }

  const semifinalLosers: TournamentParticipant[] = [];
  while (roundParticipants.length > 2) {
    const roundSize = roundParticipants.length;
    const winners: TournamentParticipant[] = [];
    const eliminated: string[] = [];
    for (let index = 0; index < roundParticipants.length; index += 2) {
      const a = roundParticipants[index];
      const b = roundParticipants[index + 1];
      const match = simulateMatch(a, b, knockoutStage(roundSize), cursor, matches.length);
      matches.push(match);
      recordStyle(match);
      const winner = participantMap.get(match.winnerId)!;
      const loser = match.winnerId === a.id ? b : a;
      winners.push(winner);
      eliminated.push(loser.id);
      if (roundSize === 4) semifinalLosers.push(loser);
    }
    eliminatedByRound.push(eliminated);
    roundParticipants = shuffle(cursor, winners);
  }

  const final = simulateMatch(
    roundParticipants[0],
    roundParticipants[1],
    "final",
    cursor,
    matches.length,
  );
  matches.push(final);
  recordStyle(final);
  const champion = participantMap.get(final.winnerId)!;
  const runnerUp =
    final.winnerId === roundParticipants[0].id ? roundParticipants[1] : roundParticipants[0];
  let bronze: TournamentParticipant | undefined;
  let fourth: TournamentParticipant | undefined;
  if (semifinalLosers.length === 2) {
    const bronzeMatch = simulateMatch(
      semifinalLosers[0],
      semifinalLosers[1],
      "bronze",
      cursor,
      matches.length,
    );
    matches.push(bronzeMatch);
    recordStyle(bronzeMatch);
    bronze = participantMap.get(bronzeMatch.winnerId)!;
    fourth =
      bronzeMatch.winnerId === semifinalLosers[0].id ? semifinalLosers[1] : semifinalLosers[0];
  }
  const excluded = new Set([champion.id, runnerUp.id, bronze?.id, fourth?.id]);
  const remaining = eliminatedByRound
    .reverse()
    .flat()
    .filter((id) => !excluded.has(id));
  return {
    ranking: [
      champion.id,
      runnerUp.id,
      ...(bronze ? [bronze.id] : []),
      ...(fourth ? [fourth.id] : []),
      ...remaining,
    ],
    semifinalLosers,
  };
}

function buildQualifiers(
  arenaRanking: readonly string[],
  styleRanking: readonly string[],
  participantMap: Map<string, TournamentParticipant>,
  slotCount: QualificationSlotCount,
): TournamentQualifier[] {
  const qualifiers: TournamentQualifier[] = [];
  const selected = new Set<string>();
  const disciplineSlotCount = getQualificationDisciplineSlotCount(slotCount);
  arenaRanking.slice(0, disciplineSlotCount).forEach((participantId, index) => {
    const participant = participantMap.get(participantId)!;
    selected.add(participantId);
    qualifiers.push({
      participantId,
      ownedContactId: participant.ownedContactId,
      source: "arena",
      rankingPosition: index + 1,
      repechage: false,
    });
  });
  for (let index = 0; index < styleRanking.length && qualifiers.length < slotCount; index += 1) {
    const participantId = styleRanking[index];
    if (selected.has(participantId)) continue;
    const participant = participantMap.get(participantId)!;
    selected.add(participantId);
    qualifiers.push({
      participantId,
      ownedContactId: participant.ownedContactId,
      source: "style",
      rankingPosition: index + 1,
      repechage: index >= disciplineSlotCount,
    });
  }
  return qualifiers;
}

export function isSecretLegendaryDefeated(
  specialty: SecretLegendaryProfile["specialty"],
  lostToOwnedInArena: boolean,
  beatenInStyle: boolean,
): boolean {
  if (specialty === "arena") return lostToOwnedInArena;
  if (specialty === "style") return beatenInStyle;
  return lostToOwnedInArena || beatenInStyle;
}

/**
 * Espone al circuito Open lo stesso generatore, gli stessi tier e le stesse
 * apparizioni leggendarie della Champion's Arena. Il chiamante si occupa poi
 * di aggregare gli atleti in coppie della stessa scuola.
 */
export function createChampionsOpenAthletes(
  state: GameState,
  count: number,
  seed: number,
): { participants: TournamentParticipant[]; nextSeed: number } {
  const cursor: RandomCursor = { seed };
  const participants = createNpcParticipants(
    state,
    "champions",
    Math.max(0, Math.floor(count)),
    cursor,
  );
  return { participants, nextSeed: cursor.seed };
}

export function createChampionsOpenAthletePairs(
  state: GameState,
  teamCount: number,
  seed: number,
  /** Average Arena and Stile of the field: Champion's by default, Reptile its own. */
  standard = TOURNAMENT_DEFINITIONS.champions.standard,
): { pairs: [TournamentParticipant, TournamentParticipant][]; nextSeed: number } {
  const cursor: RandomCursor = { seed };
  const count = Math.max(0, Math.floor(teamCount));
  const profile = TOURNAMENT_DEFINITIONS.champions.npc!;
  const slots = allocateTierSlots(count, profile.tiers);
  const participants: TournamentParticipant[] = [];
  let sequence = 0;
  profile.tiers.forEach((tier, tierIndex) => {
    for (let index = 0; index < slots[tierIndex]; index += 1) {
      participants.push(
        createNpcInTier("champions", profile, tier, "arena", cursor, sequence++),
        createNpcInTier("champions", profile, tier, "style", cursor, sequence++),
      );
    }
  });
  let normalized = normalizeNpcFieldToStandard(participants, standard);
  normalized = normalizeOrdinaryNpcsToStandard(
    maybeInsertSecretLegendaries(state, "champions", normalized, cursor),
    standard,
  );
  normalized = ensureUniqueParticipantNames(normalized, cursor);

  for (let index = 0; index + 1 < normalized.length; index += 2) {
    if (!normalized[index].secretLegendaryId || !normalized[index + 1].secretLegendaryId) continue;
    const replacement = normalized.findIndex(
      (entry, candidate) => candidate > index + 1 && !entry.secretLegendaryId,
    );
    if (replacement >= 0) {
      [normalized[index + 1], normalized[replacement]] =
        [normalized[replacement], normalized[index + 1]];
    }
  }

  const pairs: [TournamentParticipant, TournamentParticipant][] = [];
  for (let index = 0; index + 1 < normalized.length; index += 2) {
    const first = normalized[index];
    const second = normalized[index + 1];
    const anchor = first.secretLegendaryId
      ? first
      : second.secretLegendaryId
        ? second
        : first;
    const alignSchool = (participant: TournamentParticipant): TournamentParticipant => ({
      ...participant,
      schoolId: anchor.schoolId,
      schoolName: anchor.schoolName,
      city: anchor.city,
    });
    pairs.push([alignSchool(first), alignSchool(second)]);
  }
  return { pairs, nextSeed: cursor.seed };
}

function findDefeatedSecretLegendaries(
  participants: readonly TournamentParticipant[],
  matches: readonly TournamentMatch[],
  styleRanking: readonly string[],
): SecretLegendaryId[] {
  const defeated = new Set<SecretLegendaryId>();
  const ownedIds = new Set(
    participants.filter((entry) => entry.ownedContactId).map((entry) => entry.id),
  );
  for (const participant of participants) {
    if (!participant.secretLegendaryId || participant.ownedContactId) continue;
    const lostToOwnedInArena = matches.some(
      (match) =>
        (match.participantAId === participant.id || match.participantBId === participant.id) &&
        match.winnerId !== participant.id &&
        ownedIds.has(match.winnerId),
    );
    const secretStyleIndex = styleRanking.indexOf(participant.id);
    const beatenInStyle = styleRanking.slice(0, secretStyleIndex).some((id) => ownedIds.has(id));
    if (
      isSecretLegendaryDefeated(
        SECRET_LEGENDARIES[participant.secretLegendaryId].specialty,
        lostToOwnedInArena,
        beatenInStyle,
      )
    ) {
      defeated.add(participant.secretLegendaryId);
    }
  }
  return [...defeated];
}

export function getEligibleSchoolContactsFromRoster(
  contacts: readonly Contact[],
  collaborators: GameState["collaborators"],
): Contact[] {
  const collaboratorsByContactId = getCollaboratorsByContactId(collaborators);
  return contacts.filter(
    (contact) =>
      contact.status === "enrolled" &&
      hasCompletedFormOne(collaboratorsByContactId.get(contact.id)?.forms ?? contact.forms),
  );
}

export function getEligibleSchoolContacts(state: GameState): Contact[] {
  return getEligibleSchoolContactsFromRoster(state.contacts, state.collaborators);
}

export function simulateTournament(
  state: GameState,
  level: TournamentLevel,
  season: number,
  completedAt: number,
  ownedContacts: readonly Contact[],
  options: TournamentSimulationOptions = {},
): SimulatedTournament {
  const cursor: RandomCursor = {
    seed: state.randomSeed,
    styleLevel: level,
    ownedHandicap: options.ownedHandicap,
  };
  const definition = TOURNAMENT_DEFINITIONS[level];
  // A school can eventually contain thousands of athletes. Aggregate
  // preliminaries select the field before the quadratic group simulation.
  const schoolSelection =
    level === "school"
      ? selectSchoolTournamentEntrantsFromRoster(
          ownedContacts,
          state.collaborators,
          getOwnedAthleteRating(state),
        )
      : undefined;
  const chroniclesLegendaryIds =
    level === "chronicles"
      ? getChroniclesLegendaryIds().filter(
          (id) => state.network.secretLegendaries[id]?.status === "external",
        )
      : [];
  const entrants =
    level === "school"
      ? schoolSelection!.selectedContacts
      : level === "chronicles"
        ? ownedContacts.slice(0, Math.max(0, definition.fieldSize! - chroniclesLegendaryIds.length))
        : ownedContacts;
  const owned = createOwnedParticipants(state, entrants, cursor);
  const vacantQualificationContactIds = level === "school" || level === "chronicles"
    ? []
    : [...new Set(options.vacantQualificationContactIds ?? [])];
  const npcCount = level === "school"
    ? 0
    : Math.max(
        0,
        definition.fieldSize! - owned.length - vacantQualificationContactIds.length,
      );
  const npcs =
    level === "school"
      ? []
      : level === "chronicles"
        ? [
            ...chroniclesLegendaryIds.map((id) => createChroniclesSecretParticipant(id, cursor)),
            ...createChroniclesNpcParticipants(
              Math.max(0, npcCount - chroniclesLegendaryIds.length),
              cursor,
            ),
          ]
        : createNpcParticipants(state, level, npcCount, cursor);
  const participants = ensureUniqueParticipantNames(shuffle(cursor, [...owned, ...npcs]), cursor);
  const participantMap = new Map(participants.map((participant) => [participant.id, participant]));
  const matches: TournamentMatch[] = [];
  const mutableStandings: MutableStanding[] = [];
  const styleTotals = new Map(
    participants.map((participant) => [participant.id, { total: 0, count: 0 }]),
  );
  const groupSizes = getGroupSizes(
    participants.length,
    SCHOOL_MAX_GROUP_COUNT,
    level === "school" ? 1 : SCHOOL_MAX_GROUP_COUNT,
  );
  let offset = 0;
  const advancing: { participant: TournamentParticipant; standing: MutableStanding }[] = [];
  groupSizes.forEach((size, groupIndex) => {
    const group = participants.slice(offset, offset + size);
    offset += size;
    const standings = group.map((participant) => ({
      participantId: participant.id,
      groupIndex,
      wins: 0,
      assaultPoints: 0,
      styleTotal: 0,
      styleCount: 0,
      draw: roll(cursor),
    }));
    const standingsById = new Map(standings.map((standing) => [standing.participantId, standing]));
    for (let first = 0; first < group.length; first += 1) {
      for (let second = first + 1; second < group.length; second += 1) {
        const match = simulateMatch(
          group[first],
          group[second],
          "group",
          cursor,
          matches.length,
          groupIndex,
        );
        matches.push(match);
        const standingA = standingsById.get(group[first].id)!;
        const standingB = standingsById.get(group[second].id)!;
        standingsById.get(match.winnerId)!.wins += 1;
        standingA.assaultPoints += match.arenaScoreA;
        standingB.assaultPoints += match.arenaScoreB;
        standingA.styleTotal += match.styleScoreA;
        standingA.styleCount += 1;
        standingB.styleTotal += match.styleScoreB;
        standingB.styleCount += 1;
        const totalA = styleTotals.get(group[first].id)!;
        const totalB = styleTotals.get(group[second].id)!;
        totalA.total += match.styleScoreA;
        totalA.count += 1;
        totalB.total += match.styleScoreB;
        totalB.count += 1;
      }
    }
    standings.sort(compareStandings);
    mutableStandings.push(...standings);
    advancing.push(
      ...standings.slice(0, GROUP_QUALIFIER_LIMIT).map((standing) => ({
        participant: participantMap.get(standing.participantId)!,
        standing,
      })),
    );
  });

  advancing.sort((a, b) => compareStandings(a.standing, b.standing));
  const knockoutParticipants = advancing
    .slice(0, MAX_KNOCKOUT_PARTICIPANTS)
    .map((entry) => entry.participant);
  const advancingIds = new Set(knockoutParticipants.map((participant) => participant.id));
  const knockout = buildArenaKnockout(
    knockoutParticipants,
    participantMap,
    cursor,
    matches,
    styleTotals,
  );
  const groupEliminated = mutableStandings
    .filter((standing) => !advancingIds.has(standing.participantId))
    .sort(compareStandings)
    .map((standing) => standing.participantId);
  const arenaRanking = [...knockout.ranking, ...groupEliminated];
  const styleDraws = new Map(participants.map((participant) => [participant.id, roll(cursor)]));
  const styleRanking = participants
    .map((participant) => participant.id)
    .sort((a, b) => {
      const scoreA = styleTotals.get(a)!;
      const scoreB = styleTotals.get(b)!;
      const averageA = scoreA.count > 0 ? scoreA.total / scoreA.count : 0;
      const averageB = scoreB.count > 0 ? scoreB.total / scoreB.count : 0;
      return averageB - averageA || styleDraws.get(b)! - styleDraws.get(a)!;
    });
  const nextLevel = getNextTournamentLevel(level);
  const qualificationDestination = nextLevel === "academy" ||
    nextLevel === "national" ||
    nextLevel === "champions"
    ? nextLevel
    : undefined;
  const qualificationSlotCount = qualificationDestination
    ? getQualificationSlotCount(qualificationDestination, state.school.activeMembers)
    : undefined;
  const qualifiers = qualificationDestination && qualificationSlotCount
    ? buildQualifiers(arenaRanking, styleRanking, participantMap, qualificationSlotCount)
    : [];
  const podiumFor = (discipline: TournamentDiscipline, ranking: readonly string[]) =>
    ranking.slice(0, 3).map((participantId, index) => {
      const style = styleTotals.get(participantId)!;
      return {
        participantId,
        position: (index + 1) as 1 | 2 | 3,
        discipline,
        score: discipline === "style" ? style.total / Math.max(1, style.count) : index + 1,
      };
    });
  const arenaPodium = podiumFor("arena", arenaRanking);
  const stylePodium = podiumFor("style", styleRanking);
  const rewards = [arenaPodium, stylePodium].flatMap((podium) => {
    const bestOwnedResult = podium.find(
      (entry) => participantMap.get(entry.participantId)?.ownedContactId,
    );
    return bestOwnedResult
      ? [getTournamentReward(level, bestOwnedResult.discipline, bestOwnedResult.position)]
      : [];
  });
  const groupStandings: TournamentGroupStanding[] = mutableStandings.map((standing) => ({
    participantId: standing.participantId,
    groupIndex: standing.groupIndex,
    wins: standing.wins,
    assaultPoints: standing.assaultPoints,
    styleAverage: standingAverage(standing),
    qualified: advancingIds.has(standing.participantId),
  }));
  const secretLegendaryDefeatedIds =
    level === "chronicles"
      ? []
      : findDefeatedSecretLegendaries(participants, matches, styleRanking);
  return {
    nextSeed: cursor.seed,
    result: {
      id: `tournament-${level}-${season}-${completedAt}`,
      level,
      season,
      completedAt,
      participants,
      matches,
      groupStandings,
      arenaRanking,
      styleRanking,
      arenaPodium,
      stylePodium,
      qualifiers,
      rewards,
      secretLegendaryDefeatedIds,
      schoolPreliminary: schoolSelection?.preliminary,
      qualificationAllocation: qualificationDestination && qualificationSlotCount
        ? {
            destinationLevel: qualificationDestination,
            activeMembers: state.school.activeMembers,
            slotCount: qualificationSlotCount,
          }
        : undefined,
      vacantQualificationContactIds: vacantQualificationContactIds.length > 0
        ? vacantQualificationContactIds
        : undefined,
    },
  };
}

export function describeTournamentParticipant(participant: TournamentParticipant): string {
  return `${participantName(participant)} · ${participant.schoolName}`;
}
