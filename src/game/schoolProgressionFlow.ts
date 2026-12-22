import { withFunds } from "./fundsHistory";
import { recordIncomeBySource } from "./membershipEconomy";
import { createAnnualLedger } from "./annualReport";
import { addCareer, getSchoolGadgetsSold, getSchoolHistory, recordCareer } from "./career";
import { getSchoolYear } from "./calendar";
import { getGameMonthPosition } from "./eventCooldowns";
import { describeAchievementKey, getNewAchievementKeys } from "../content/achievements";
import { getFundsGainMultiplier, getPermanentUpgradeLevels } from "../content/upgrades";
import {
  SHORT_GOALS,
  createNextShortGoal,
  createShortGoalFromStatistics,
  getShortGoalActivationBaseline,
  getShortGoalProgress,
  getShortGoalReward,
  getShortGoalValue,
  isShortGoalActive,
} from "../content/shortGoals";
import { formatCurrency, formatList, formatStat } from "../shared/formatters";
import { refreshWritingCampaignCopies } from "./campaignContent";
import { GAME_CONFIG } from "./config";
import { scaleCurrencyGain } from "./economy";
import { getWritingPower } from "./formulas";
import { createInitialState } from "./initialState";
import { openGadgetSector } from "./gadgetFlow";
import { restoreCareerGadgets, syncGadgetBest } from "./gadgetReturns";
import { FOUNDATION_MOMENT } from "./moments";
import { canFoundSchool } from "./progression";
import { nextRandom } from "./random";
import { transferFollowers } from "./social";
import {
  getBusinessMultiplier,
  NO_REPUTATION_SPENDING,
  REPUTATION_UPGRADE_IDS,
  getPrestigeReputationPreview,
  addSchoolToMap,
  getReputationLevel,
  getSpentReputation,
  isValidReputationSpending,
  type ReputationSpending,
} from "./reputation";
import { addMessage } from "./stateUpdates";
import type {
  Contact,
  GameState,
  LegendaryCollaboratorProgress,
  RetainedLegendaryProgress,
  SchoolFoundationDetails,
} from "./types";

/**
 * A new school starts every Leggendario from zero: met again, they bring only
 * who they are (natural Arena/Stile). The key stays so Ludodex, traguardi and
 * unlocked Leggendari Segreti do not change.
 */
export function forgetLegendaryProgress(
  retained: Pick<RetainedLegendaryProgress, "joinedAt" | "arenaBase" | "styleBase">,
): RetainedLegendaryProgress {
  return {
    forms: [],
    instructorForms: [],
    technicianForms: [],
    formBranchPreferences: [],
    joinedAt: retained.joinedAt,
    arenaBase: retained.arenaBase,
    styleBase: retained.styleBase,
  };
}

function prepareLegendaryProgressForNewSchool(
  state: GameState,
): LegendaryCollaboratorProgress {
  const retainedProgress = Object.fromEntries(
    Object.entries(state.legendaryCollaborators.retainedProgress).map(([id, retained]) =>
      [id, retained && forgetLegendaryProgress(retained)]),
  ) as LegendaryCollaboratorProgress["retainedProgress"];
  for (const contact of state.contacts) {
    if (contact.status !== "enrolled" || !contact.specialProfileId) continue;
    retainedProgress[contact.specialProfileId] = forgetLegendaryProgress({
      joinedAt: contact.acquiredAt,
      arenaBase: contact.arenaBase,
      styleBase: contact.styleBase,
    });
  }
  return {
    ...state.legendaryCollaborators,
    enrolledProfileIds: [],
    retainedProgress,
  };
}

function formatRent(value: number): string {
  return `${new Intl.NumberFormat("it-IT", { maximumFractionDigits: 0 }).format(value)} €`;
}

export function foundSchool(
  state: GameState,
  details: SchoolFoundationDetails,
  now: number,
  spending: ReputationSpending = NO_REPUTATION_SPENDING,
): GameState {
  if (!canFoundSchool(state) || !details.name.trim() || !details.city.trim()) return state;
  const rent = getPrestigeReputationPreview(state);
  const availableReputation = state.network.reputation + rent.points;
  if (!isValidReputationSpending(state, spending, availableReputation)) return state;
  const legendaryProgress = prepareLegendaryProgressForNewSchool(state);
  // A random Leggendario of the school (secret ones too) follows the player.
  const legendaryMembers = state.contacts.filter((contact) =>
    contact.status === "enrolled" && contact.specialProfileId,
  );
  const [legendaryRoll, seedAfterLegendary] = nextRandom(state.randomSeed);
  const follower = legendaryMembers[Math.floor(legendaryRoll * legendaryMembers.length)];
  const followerId = follower?.specialProfileId;
  const audience = transferFollowers(state.school.followers, followerId ? seedAfterLegendary : state.randomSeed);
  // The follower keeps nothing it earned: no Forms, attestati, courses or experience.
  // Only who they are (name, rarity, natural Arena/Stile) comes along.
  const carried: Contact | undefined = follower && {
    id: follower.id,
    firstName: follower.firstName,
    gender: follower.gender,
    appearance: follower.appearance,
    lastName: follower.lastName,
    email: follower.email,
    source: follower.source,
    acquiredAt: now,
    status: "enrolled",
    rarity: follower.rarity,
    specialProfileId: follower.specialProfileId,
    ...(follower.secretLegendaryId ? { secretLegendaryId: follower.secretLegendaryId } : {}),
    forms: [],
    arenaBase: follower.arenaBase,
    styleBase: follower.styleBase,
    tournamentExperience: 0,
    formBranchPreferences: [],
    agonistCourseCompletions: 0,
    agonistCourseArenaBonus: 0,
    agonistCourseStyleBonus: 0,
  };
  const fresh = createInitialState(now, state.profile.displayName, false, carried && followerId
    ? {
        ...legendaryProgress,
        enrolledProfileIds: [followerId],
        retainedProgress: {
          ...legendaryProgress.retainedProgress,
          [followerId]: forgetLegendaryProgress({
            joinedAt: now,
            arenaBase: carried.arenaBase,
            styleBase: carried.styleBase,
          }),
        },
      }
    : legendaryProgress);
  const carriedMembers: Contact[] = carried
    ? [{ ...carried, enrolledMonth: fresh.school.currentMonth }]
    : [];
  // Points in the rent are consumed: they lock a fixed rent from this school only.
  const monthlyRent = Math.round(rent.rentPerPoint * spending.rent);
  const archivedSchool = {
    name: state.school.name,
    city: state.school.city,
    fame: state.school.fame,
  };
  const history = getSchoolHistory(state, now);
  const careerStatistics = recordCareer(addCareer(state, {
    schoolsRecorded: 1,
    previousSchoolMonths: history.months,
    previousSuperbaWins: history.superbaWins,
    reputationEarned: rent.points,
    perfectPhrases: state.player.perfectPhrases ?? 0,
    gadgetsSold: getSchoolGadgetsSold(state),
  }), {
    maxRentPoints: spending.rent,
    earliestFoundationYear: getSchoolYear(state.school.currentMonth),
  }).statistics;
  // The last step may not have recorded today's qualities yet.
  const gadgetBest = syncGadgetBest(state).network.gadgetBest;
  const nextState: GameState = {
    ...fresh,
    createdAt: state.createdAt,
    randomSeed: audience.nextSeed,
    contacts: [...carriedMembers, ...fresh.contacts],
    school: {
      ...fresh.school,
      followers: audience.retained,
      followersAtFoundation: audience.retained,
      activeMembers: carriedMembers.length,
      peakActiveMembers: carriedMembers.length,
      name: details.name.trim(),
      city: details.city.trim(),
    },
    // Corso X and «Il tempo è denaro» stay for the whole career (Andrea, 14/10),
    // with the game speed the player had chosen.
    upgrades: { ...fresh.upgrades, ...getPermanentUpgradeLevels(state.upgrades) },
    music: state.music,
    appearancePurchases: state.appearancePurchases,
    automation: state.automation.gameSpeed === undefined
      ? fresh.automation
      : { ...fresh.automation, gameSpeed: state.automation.gameSpeed },
    network: {
      reputation: availableReputation - getSpentReputation(spending),
      reputationUpgrades: Object.fromEntries(REPUTATION_UPGRADE_IDS.map((id) => [
        id,
        getReputationLevel(state, id) + (spending.upgrades[id] ?? 0),
      ])),
      schools: addSchoolToMap(state.network.schools, archivedSchool),
      schoolCount: state.network.schoolCount + 1,
      monthlyRent: state.network.monthlyRent + monthlyRent,
      prestigeOfferSent: false,
      secretLegendaries: state.network.secretLegendaries,
      ...(state.network.superbaTournament ? { superbaTournament: true } : {}),
      // «Un procione in palestra» keeps doubling for the whole save.
      ...(state.network.raccoonVisits ? { raccoonVisits: state.network.raccoonVisits } : {}),
      ...(state.network.gadgetMastery ? { gadgetMastery: state.network.gadgetMastery } : {}),
      ...(gadgetBest ? { gadgetBest } : {}),
    },
    tournaments: {
      ...fresh.tournaments,
      ordinaryVictoryAchieved: state.tournaments.ordinaryVictoryAchieved,
    },
    achievements: state.achievements,
    // Il finale è di carriera: sopravvive alla fondazione (§ 17.7).
    finale: state.finale?.cthulhu ? {
      ...state.finale,
      cthulhu: {
        ...state.finale.cthulhu,
        retryAtMonth: fresh.school.currentMonth + Math.max(0,
          state.finale.cthulhu.retryAtMonth - getGameMonthPosition(state, now)),
      },
    } : state.finale ?? { completato: false },
    // The constellation of the Network plays at every new school.
    moments: { ...state.moments, queue: [...state.moments.queue, FOUNDATION_MOMENT] },
    // Scenes already seen (or skipped) in an earlier school never come back.
    tutorial: {
      ...fresh.tutorial,
      completedSceneIds: state.tutorial.completedSceneIds,
      skippedSceneIds: state.tutorial.skippedSceneIds,
    },
    // A discovered secret path stays known in every later school; only its level resets.
    secretUpgradeDiscoveries: state.secretUpgradeDiscoveries,
    legendaryCollaborators: fresh.legendaryCollaborators,
    statistics: careerStatistics,
    // The September check measures what this school earned: start from the career total
    // carried in the statistics, not from 0 (15/10/2026: it read the whole career as wealth).
    lightInflation: { ...fresh.lightInflation, eurosEarnedAtCheck: careerStatistics.eurosEarned },
    messages: state.messages,
    // Missions start again from series 1; the baseline is the career statistics carried over.
    shortGoal: createShortGoalFromStatistics(careerStatistics, 0, now),
  };
  // Social and Gadget, once opened, are open from day one in every later school.
  const withCareerUnlocks: GameState = {
    ...nextState,
    unlocks: { ...nextState.unlocks, social: state.unlocks.social },
  };
  // Gadget di carriera (15/10/2026): the Portachiavi Comune is on sale from day one if it was before.
  const opened = state.unlocks.gadget
    ? restoreCareerGadgets(openGadgetSector(withCareerUnlocks), now)
    : withCareerUnlocks;
  // The new school's first pagella counts from today, not from the career totals
  // carried in the statistics (14/10/2026: it showed the whole previous school).
  const withLedger: GameState = { ...opened, annual: { ...opened.annual, ledger: createAnnualLedger(opened, now) } };
  const announced = addMessage(
    refreshWritingCampaignCopies(withLedger),
    now,
    `${details.city.trim()} ha una scuola`,
    `${state.school.name} entra nel Network` +
      (monthlyRent > 0 ? ` e ti versa ${formatRent(monthlyRent)} al mese, puntuale come una quota.` : ".") +
      ` Reputazione +${rent.points}, ${availableReputation - getSpentReputation(spending)} punti ancora da spendere.` +
      (state.school.followers > 0
        ? ` Nel cambio di sede perdi ${formatStat(state.school.followers - audience.retained)} follower. Riparti con ${formatStat(audience.retained)} follower e zero Fama.`
        : "") +
      (follower ? ` ${follower.firstName} ${follower.lastName} ha già la borsa pronta: è il primo iscritto della nuova scuola.` : ""),
    "system",
  );
  return {
    ...announced,
    player: { writingPower: getWritingPower(announced) },
  };
}

/** Unlocks the achievements reached (4.4): no reward, one Posta message per batch. */
export function grantAchievements(state: GameState, now: number): GameState {
  const earned = getNewAchievementKeys(state);
  if (earned.length === 0) return state;
  const unlocked: GameState = { ...state, achievements: [...state.achievements, ...earned] };
  const names = earned.map(describeAchievementKey);
  return addMessage(
    unlocked,
    now,
    earned.length === 1 ? `Nuovo traguardo: ${names[0]}` : `${earned.length} traguardi in un colpo`,
    earned.length === 1
      ? "Già appeso in bacheca, nella LudoWiki."
      : `${formatList(earned.length > 3 ? [...names.slice(0, 3), `altri ${earned.length - 3}`] : names)}. La bacheca della LudoWiki comincia a riempirsi.`,
    "system",
    "other",
    "progress",
  );
}

export function synchronizeInactiveShortGoal(
  state: GameState,
  now: number,
): GameState {
  if (isShortGoalActive(state)) return state;
  const baseline = getShortGoalValue(state, state.shortGoal.definitionId);
  const reactivationStartedAt = state.school.euros < GAME_CONFIG.shortGoalActivationBalance
    ? state.shortGoal.reactivationStartedAt ?? now
    : undefined;
  return baseline === state.shortGoal.baseline &&
      reactivationStartedAt === state.shortGoal.reactivationStartedAt
    ? state
    : {
        ...state,
        shortGoal: {
          ...state.shortGoal,
          baseline,
          reactivationStartedAt,
        },
      };
}

export function refreshShortGoalAvailability(
  state: GameState,
  now: number,
): GameState {
  if (isShortGoalActive(state)) {
    const hasProgress = getShortGoalProgress(state) >= 1;
    if (state.school.euros < GAME_CONFIG.shortGoalActivationBalance || hasProgress) {
      return state;
    }
    return {
      ...state,
      shortGoal: {
        ...state.shortGoal,
        baseline: getShortGoalValue(state, state.shortGoal.definitionId),
        startedAt: now,
        isActive: false,
        reactivationStartedAt: undefined,
      },
    };
  }

  const synchronized = synchronizeInactiveShortGoal(state, now);
  const reactivationStartedAt = synchronized.shortGoal.reactivationStartedAt;
  if (
    synchronized.school.euros >= GAME_CONFIG.shortGoalActivationBalance ||
    reactivationStartedAt === undefined ||
    now - reactivationStartedAt < GAME_CONFIG.shortGoalReactivationDelayMs
  ) {
    return synchronized;
  }
  return {
    ...synchronized,
    shortGoal: {
      ...synchronized.shortGoal,
      baseline: getShortGoalActivationBaseline(synchronized, synchronized.shortGoal.definitionId),
      startedAt: now,
      isActive: true,
      reactivationStartedAt: undefined,
    },
  };
}

export function completeShortGoal(
  state: GameState,
  now: number,
  gainMultiplier: number,
): GameState {
  const available = refreshShortGoalAvailability(state, now);
  if (!isShortGoalActive(available)) return available;
  if (getShortGoalProgress(available) < available.shortGoal.target) return available;

  const definition = SHORT_GOALS[available.shortGoal.definitionId];
  const reward = scaleCurrencyGain(getShortGoalReward(available.shortGoal) * getBusinessMultiplier(available), gainMultiplier * getFundsGainMultiplier(available.upgrades));
  const completedCount = available.shortGoal.completedCount + 1;
  const rewarded: GameState = {
    ...available,
    school: withFunds(available.school, available.school.euros + reward, `Missione · ${definition.title}`),
    statistics: {
      ...recordIncomeBySource(available.statistics, { missions: reward }),
      eurosEarned: available.statistics.eurosEarned + reward,
    },
  };
  const nextGoal = createNextShortGoal(rewarded, completedCount, now);
  const progressed = definition.id === "send-emails" && available.shortGoal.completedCount === 0 &&
      available.network.schoolCount === 0
    ? addMessage(
        { ...rewarded, shortGoal: nextGoal },
        now,
        "Si esce dalla palestra",
        "Tre inviti, missione compiuta. Ora la scuola può farsi vedere in giro: Eventi è nella barra a sinistra.",
        "system",
      )
    : { ...rewarded, shortGoal: nextGoal };
  return addMessage(
    progressed,
    now,
    `Missione compiuta: ${definition.title}`,
    `${definition.completionNarrative} +${formatCurrency(reward)}.`,
    "positive",
    "other",
    "progress",
  );
}
