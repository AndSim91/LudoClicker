import { getUpgradeEffectTotal } from "../content/upgrades";
import { getContactBaseStats } from "./athleteStats";
import { getPreparationFavoriteChance } from "./athleticPreparation";
import { getFormTrainingYear, isSummerBreak } from "./calendar";
import { nextRandom } from "./random";
import {
  gainFollowers,
  getSocialDoubleFollowerChance,
  getSocialFollowerChance,
} from "./social";
import type { Contact, GameState } from "./types";

/**
 * Preparazione atletica (Andrea, 14/10): only athletes who took Arena Tecnica or
 * the Corso Agonisti in this school year grow. Members in the archive are never
 * people. The course year starts in July, when no course can start: in July and
 * August the courses of the year just ended still count.
 */
export function isAthleticPreparationTarget(
  contact: Pick<Contact, "status" | "lastAgonistCourseYear">,
  currentMonth: number,
): boolean {
  const year = getFormTrainingYear(currentMonth);
  const course = contact.lastAgonistCourseYear;
  return contact.status === "enrolled" && course !== undefined &&
    (course === year || (isSummerBreak(currentMonth) && course === year - 1));
}

const preparationTargetCache = new WeakMap<readonly Contact[], { month: number; indices: number[] }>();

/** Contiamo le sole schede allenabili. Lo stesso elenco serve per assegnare i punti. */
export function getAthleticPreparationTargets(
  contacts: readonly Contact[],
  currentMonth: number,
): readonly number[] {
  const cached = preparationTargetCache.get(contacts);
  if (cached?.month === currentMonth) return cached.indices;
  const indices: number[] = [];
  for (let i = 0; i < contacts.length; i++) {
    if (isAthleticPreparationTarget(contacts[i], currentMonth)) indices.push(i);
  }
  preparationTargetCache.set(contacts, { month: currentMonth, indices });
  return indices;
}

/** Un numero indica lezioni successive. Per le lezioni simultanee ogni voce
 * contiene i punti prodotti da un singolo istruttore per il suo allievo. */
export function improveRandomAthletes(
  state: GameState,
  lessons: number | readonly number[],
): { state: GameState; improvements: number } {
  const targets = getAthleticPreparationTargets(state.contacts, state.school.currentMonth);
  const sequential = typeof lessons === "number";
  const count = sequential ? lessons : Math.min(lessons.length, targets.length);
  if (count <= 0 || targets.length === 0) return { state, improvements: 0 };

  const enrolledIndices = [...targets];
  const favoriteIndices: number[] = [];
  const enrolledPositionById = new Map<string, number>();
  const favoritePositionById = new Map<string, number>();
  for (const index of targets) {
    const contact = state.contacts[index];
    enrolledPositionById.set(contact.id, enrolledPositionById.size);
    if (contact.favorite === true) {
      favoritePositionById.set(contact.id, favoriteIndices.length);
      favoriteIndices.push(index);
    }
  }

  // Scambiamo con l'ultimo elemento per evitare di scorrere tutta la scuola
  // ogni volta che un atleta riceve il suo istruttore.
  function removeAssigned(indices: number[], positions: Map<string, number>, id: string) {
    const position = positions.get(id);
    if (position === undefined) return;
    const last = indices.pop()!;
    positions.delete(id);
    if (position < indices.length) {
      indices[position] = last;
      positions.set(state.contacts[last].id, position);
    }
  }

  const contacts = [...state.contacts];
  let nextSeed = state.randomSeed;
  let lastImprovedAthlete: string | undefined;
  let lastImprovedAthleteId: string | undefined;
  let previousAthleteId = state.automation.lastImprovedAthleteId;
  let improvements = 0;
  for (let index = 0; index < count; index += 1) {
    const [favoriteRoll, seedAfterFavorite] = nextRandom(nextSeed);
    const [athleteRoll, seedAfterAthlete] = nextRandom(seedAfterFavorite);
    nextSeed = seedAfterAthlete;
    const storedPreviousEnrolledPosition = previousAthleteId
      ? enrolledPositionById.get(previousAthleteId)
      : undefined;
    const previousEnrolledPosition = storedPreviousEnrolledPosition !== undefined &&
        enrolledIndices.length > 1
      ? storedPreviousEnrolledPosition
      : undefined;
    const previousFavoritePosition = previousAthleteId
        && previousEnrolledPosition !== undefined
      ? favoritePositionById.get(previousAthleteId)
      : undefined;
    const availableFavoriteCount = favoriteIndices.length -
      (previousFavoritePosition === undefined ? 0 : 1);
    const availableCount = enrolledIndices.length - (previousEnrolledPosition === undefined ? 0 : 1);
    const candidateIndices =
      favoriteRoll < getPreparationFavoriteChance(availableCount, availableFavoriteCount)
        ? favoriteIndices
        : enrolledIndices;
    const excludedPosition = candidateIndices === favoriteIndices
      ? previousFavoritePosition
      : previousEnrolledPosition;
    const candidateCount = candidateIndices.length -
      (excludedPosition === undefined ? 0 : 1);
    const rolledPosition = Math.min(
      candidateCount - 1,
      Math.floor(athleteRoll * candidateCount),
    );
    const candidatePosition = excludedPosition !== undefined && rolledPosition >= excludedPosition
      ? rolledPosition + 1
      : rolledPosition;
    const contactIndex = candidateIndices[candidatePosition];
    const contact = contacts[contactIndex];
    const stats = getContactBaseStats(contact);
    const points = sequential ? 1 : lessons[index];
    let arena = stats.arena;
    let style = stats.style;
    for (let point = 0; point < points; point++) {
      const [statRoll, seed] = nextRandom(nextSeed);
      nextSeed = seed;
      if (statRoll < 0.5) arena++;
      else style++;
    }
    contacts[contactIndex] = { ...contact, arenaBase: arena, styleBase: style };
    if (!sequential && index + 1 < count) {
      removeAssigned(enrolledIndices, enrolledPositionById, contact.id);
      removeAssigned(favoriteIndices, favoritePositionById, contact.id);
    }
    lastImprovedAthlete = `${contact.firstName} ${contact.lastName}`;
    lastImprovedAthleteId = contact.id;
    previousAthleteId = contact.id;
    improvements += points;
  }

  return {
    state: {
      ...state,
      randomSeed: nextSeed,
      contacts,
      automation: {
        ...state.automation,
        lastImprovedAthlete,
        lastImprovedAthleteId,
      },
    },
    improvements,
  };
}

export interface SocialContentOutcome {
  state: GameState;
  cycles: number;
  followersGained: number;
}

export function resolveSocialContentCycles(
  state: GameState,
  cycleCount: number,
): SocialContentOutcome {
  const cycles = Math.max(0, Math.floor(cycleCount));
  if (cycles === 0) {
    return {
      state,
      cycles: 0,
      followersGained: 0,
    };
  }

  let nextSeed = state.randomSeed;
  let followersGained = 0;
  const followerChance = getSocialFollowerChance(state.upgrades);
  const doubleFollowerChance = getSocialDoubleFollowerChance(state.upgrades);
  // Progetto Influencer: every content brings these Follower on top of the roll.
  const extraFollowers = getUpgradeEffectTotal(state.upgrades, "socialExtraFollowers");
  for (let index = 0; index < cycles; index += 1) {
    const [followerRoll, seedAfterFollower] = nextRandom(nextSeed);
    nextSeed = seedAfterFollower;
    const gained = followerRoll < doubleFollowerChance
      ? 2
      : followerRoll < followerChance
        ? 1
        : 0;
    followersGained += gained + extraFollowers;
  }

  const { school, statistics } = gainFollowers(state, followersGained);
  const nextState: GameState = {
    ...state,
    randomSeed: nextSeed,
    school,
    statistics: {
      ...statistics,
      socialContentCycles: statistics.socialContentCycles + cycles,
    },
  };

  return {
    state: nextState,
    cycles,
    followersGained,
  };
}
