import { withFunds } from "./fundsHistory";
import { recordIncomeBySource } from "./membershipEconomy";
import { getFundsGainMultiplier } from "../content/upgrades";
import { getBusinessMultiplier } from "./reputation";
import { formatCurrency, formatList } from "../shared/formatters";
import { addCareer } from "./career";
import { getSecretLegendaryProfile, SECRET_LEGENDARY_IDS } from "../content/secretLegendaries";
import { TOURNAMENT_DEFINITIONS, TOURNAMENT_LEVEL_ORDER } from "../content/tournaments";
import { getCircuitQualification, nextPodiumQualification } from "./tournamentQualification";
import { getGameYear } from "./calendar";
import { createChroniclesVictoryChallenge } from "./chroniclesFlow";
import { GAME_CONFIG } from "./config";
import { makeGameId } from "./ids";
import { hasPrestigeTitle, isGameAreaUnlocked } from "./progression";
import { isAcademyTappaOpen, isTutorialScenePending, SECRET_LEGENDARY_TUTORIAL_SCENE_ID } from "./tutorialProgress";
import { unlockTournamentsIfEligible } from "./unlocks";
import { nextRandom } from "./random";
import { createSecretLegendaryContact } from "./secretLegendaryRoster";
import { closeOrdinaryRecruitment } from "./tournamentRecruitment";
import { addMessage } from "./stateUpdates";
import { noteNarrativeEvent } from "./yearDigest";
import { SECRET_DEFEAT_EVENTS } from "../content/narrativeEvents";
import {
  creditTournamentRewards,
  describeTournamentRewardBonus,
  prepareTournamentRewards,
} from "./tournamentRewardFlow";
import { getEligibleSchoolContacts, simulateTournament } from "./tournamentSimulation";
import type {
  Contact,
  GameState,
  SecretLegendaryId,
  TournamentLevel,
  TournamentResult,
} from "./types";
import { unlockGadgetSectorFromTournamentResult } from "./gadgetFlow";
import { unlockReptileFromTournamentResult } from "./reptileUnlock";
import { compactDetailedTournamentResults } from "./tournamentHistory";

const LEVEL_BY_CALENDAR_MONTH: Partial<Record<number, TournamentLevel>> = {
  12: "school",
  4: "academy",
  6: "national",
  11: "champions",
};

export function compactTournamentHistory(state: GameState): GameState {
  const results = compactDetailedTournamentResults(state.tournaments.results);
  const missedTournaments = state.tournaments.missedTournaments.slice(
    -GAME_CONFIG.recentMissedTournamentsLimit,
  );
  const skippedSeasons = state.tournaments.skippedSeasons.slice(
    -GAME_CONFIG.recentMissedTournamentsLimit,
  );
  if (
    results.length === state.tournaments.results.length &&
    missedTournaments.length === state.tournaments.missedTournaments.length &&
    skippedSeasons.length === state.tournaments.skippedSeasons.length
  ) return state;

  return {
    ...state,
    tournaments: {
      ...state.tournaments,
      results,
      missedTournaments,
      skippedSeasons,
    },
  };
}

function getCalendarMonth(absoluteMonth: number): number {
  return ((Math.max(1, absoluteMonth) - 1) % 12) + 1;
}

export function getTournamentSeason(level: TournamentLevel, absoluteMonth: number): number {
  const year = getGameYear(absoluteMonth);
  // Season 0 = the Open tournaments of the first calendar year: nobody can be qualified yet.
  return level === "school" ? year : year - 1;
}

export function scheduleSecretLegendaryTrial(
  state: GameState,
  id: SecretLegendaryId,
  now: number,
): GameState {
  const profile = getSecretLegendaryProfile(id);
  if (profile.recruitment === "never" || profile.level === "chronicles") return state;
  const progress = state.network.secretLegendaries[id] ?? {
    status: "external",
    defeats: 0,
    failedTrials: 0,
  };
  if (progress.status !== "external") return state;
  const existingContact = state.contacts.find((contact) => contact.secretLegendaryId === id);
  if (existingContact?.status === "enrolled") return state;
  const existingTrial = existingContact && state.scheduledTrials.find(
    (trial) => trial.contactId === existingContact.id && trial.status === "scheduled",
  );
  if (existingTrial?.secretLegendaryId) return state;
  const [resultSeed, nextSeed] = nextRandom(state.randomSeed);
  const contact = createSecretLegendaryContact(state, id, now, "trialScheduled");
  const contactId = contact.id;
  const scheduled: GameState = {
    ...state,
    randomSeed: nextSeed,
    contacts: existingContact
      ? state.contacts.map((candidate) => candidate.id === contactId ? contact : candidate)
      : [...state.contacts, contact],
    scheduledTrials: [...state.scheduledTrials, {
      id: makeGameId("trial", now, `${id}-${progress.defeats + 1}`),
      contactId,
      startsAt: now,
      resolvesAt: now + GAME_CONFIG.secretLegendaryTrialDurationMs,
      resultSeed,
      status: "scheduled",
      secretLegendaryId: id,
    }],
    legendaryCollaborators: {
      ...state.legendaryCollaborators,
      encounteredProfileIds: state.legendaryCollaborators.encounteredProfileIds.includes(id)
        ? state.legendaryCollaborators.encounteredProfileIds
        : [...state.legendaryCollaborators.encounteredProfileIds, id],
    },
    network: {
      ...state.network,
      secretLegendaries: {
        ...state.network.secretLegendaries,
        [id]: { ...progress, status: "trial", defeats: progress.defeats + 1 },
      },
    },
    statistics: { ...state.statistics, trialsBooked: state.statistics.trialsBooked + (existingTrial ? 0 : 1) },
  };
  return existingContact ? closeOrdinaryRecruitment(scheduled, contact, now) : scheduled;
}

export function resolveSecretLegendaryDefeat(
  state: GameState,
  id: SecretLegendaryId,
  now: number,
): GameState {
  const profile = getSecretLegendaryProfile(id);
  if (profile.recruitment !== "never") {
    return scheduleSecretLegendaryTrial(state, id, now);
  }

  const progress = state.network.secretLegendaries[id] ?? {
    status: "external",
    defeats: 0,
    failedTrials: 0,
  };
  const euros = (profile.defeatRewardEuros ?? 0) * getFundsGainMultiplier(state.upgrades) * getBusinessMultiplier(state);
  const event = SECRET_DEFEAT_EVENTS[id as keyof typeof SECRET_DEFEAT_EVENTS];
  const rewardedState: GameState = {
    ...state,
    school: withFunds(state.school, state.school.euros + euros, "prizes", event?.title ?? "Premio Leggendario"),
    statistics: {
      ...recordIncomeBySource(state.statistics, { prizes: euros }),
      eurosEarned: state.statistics.eurosEarned + euros,
      narrativeEvents: state.statistics.narrativeEvents + (event ? 1 : 0),
    },
    network: {
      ...state.network,
      secretLegendaries: {
        ...state.network.secretLegendaries,
        [id]: {
          ...progress,
          status: "external",
          defeats: progress.defeats + 1,
        },
      },
    },
    // No scene for who never enrolls: an Evento in La mia giornata (08/10).
    narrative: event
      ? {
          ...state.narrative,
          history: [
            ...state.narrative.history,
            {
              id: makeGameId("narrative", now, `${id}-${progress.defeats + 1}`),
              definitionId: event.id,
              title: event.title,
              occurredAt: now,
              summary: event.description,
              effects: { euros: euros || undefined },
            },
          ].slice(-GAME_CONFIG.narrativeHistoryLimit),
        }
      : state.narrative,
  };
  return event ? noteNarrativeEvent(rewardedState, event.title) : rewardedState;
}

/** Risolve tutti gli incontri prima di annunciare l'eventuale doppietta. */
export function resolveTournamentSecrets(
  state: GameState,
  defeated: readonly SecretLegendaryId[],
  tournamentName: string,
  now: number,
): GameState {
  let next = state;
  for (const id of defeated) next = resolveSecretLegendaryDefeat(next, id, now);
  const bookedTrial = defeated.some((id) =>
    state.network.secretLegendaries[id]?.status !== "trial" &&
    next.network.secretLegendaries[id]?.status === "trial");
  if (
    !bookedTrial ||
    state.tutorial.secretLegendaryTrial ||
    !isTutorialScenePending(state, SECRET_LEGENDARY_TUTORIAL_SCENE_ID)
  ) return next;

  // Nei vecchi salvataggi una donazione non conta come prima prova.
  const alreadyHadTrial = SECRET_LEGENDARY_IDS.some((id) =>
    state.network.secretLegendaries[id]?.defeats > 0 &&
    getSecretLegendaryProfile(id).recruitment !== "never");
  if (alreadyHadTrial) return next;

  return {
    ...next,
    tutorial: {
      ...next.tutorial,
      secretLegendaryTrial: { tournamentName, double: defeated.length > 1 },
    },
  };
}

function recordMissedTournament(
  state: GameState,
  level: TournamentLevel,
  season: number,
  reason: "insufficient-members" | "not-qualified",
  now: number,
): GameState {
  const label = TOURNAMENT_DEFINITIONS[level].label;
  // Un invito già assegnato per una gara successiva resta prenotato anche dopo un ritiro.
  const pending = state.tournaments.qualification;
  const keepInvitation = pending?.season === season &&
    TOURNAMENT_LEVEL_ORDER.indexOf(pending.level) > TOURNAMENT_LEVEL_ORDER.indexOf(level);
  const qualification = keepInvitation ? pending : nextPodiumQualification(state, level, season);
  const skippedSeasons = reason === "insufficient-members" &&
    !state.tournaments.skippedSeasons.includes(season)
    ? [...state.tournaments.skippedSeasons, season].slice(
        -GAME_CONFIG.recentMissedTournamentsLimit,
      )
    : state.tournaments.skippedSeasons;
  return addMessage({
    ...state,
    tournaments: {
      ...state.tournaments,
      qualification,
      immuneContactIds: keepInvitation ? state.tournaments.immuneContactIds : qualification?.contactIds ?? [],
      skippedSeasons,
      missedTournaments: [
        ...state.tournaments.missedTournaments,
        { level, season, reason },
      ].slice(-GAME_CONFIG.recentMissedTournamentsLimit),
    },
  }, now, `${label} saltato`, reason === "insufficient-members"
    ? `Servono ${GAME_CONFIG.tournamentMinimumMembers} iscritti con almeno Forma 1. Restano validi gli eventuali inviti per i podi dell'anno scorso.`
    : "Nessuno dei nostri si è qualificato per questa gara.",
  "neutral", "focused", "tournaments");
}

export function applyTournamentResult(
  state: GameState,
  result: TournamentResult,
  nextSeed: number,
  now: number,
): GameState {
  const resolvedResult = prepareTournamentRewards(state, result, now);
  const qualification = getCircuitQualification(resolvedResult)
    ?? nextPodiumQualification(state, resolvedResult.level, resolvedResult.season);
  const participatingOwnedIds = new Set(resolvedResult.participants.flatMap((participant) =>
    participant.ownedContactId ? [participant.ownedContactId] : []
  ));
  const arenaWinner = resolvedResult.participants.find(
    (entry) => entry.id === resolvedResult.arenaRanking[0],
  );
  const styleWinner = resolvedResult.participants.find(
    (entry) => entry.id === resolvedResult.styleRanking[0],
  );
  const championOwned = resolvedResult.level === "champions" &&
    Boolean(arenaWinner?.ownedContactId || styleWinner?.ownedContactId);
  const academyOwned = resolvedResult.level === "academy" &&
    Boolean(arenaWinner?.ownedContactId || styleWinner?.ownedContactId);
  const nationalOwned = resolvedResult.level === "national" &&
    Boolean(arenaWinner?.ownedContactId || styleWinner?.ownedContactId);
  const chroniclesOwned = resolvedResult.level === "chronicles" &&
    Boolean(arenaWinner?.ownedContactId || styleWinner?.ownedContactId);
  const ordinaryTournamentWon = didSchoolWinOrdinaryTournament(resolvedResult);
  const chroniclesKeyEarned = didSchoolEarnChroniclesKey(resolvedResult);
  // Dalla seconda stagione, chi partecipa ai primi due tornei impara più in fretta
  // fino al primo titolo. Il risultato della gara appena disputata resta invariato.
  const experienceGain = state.network.schoolCount === 0 && !hasPrestigeTitle(state) &&
    resolvedResult.season >= 2 && (resolvedResult.level === "school" || resolvedResult.level === "academy")
    ? 2 : 1;
  let nextState: GameState = {
    ...state,
    randomSeed: nextSeed,
    contacts: state.contacts.map((contact) => participatingOwnedIds.has(contact.id)
      ? { ...contact, tournamentExperience: (contact.tournamentExperience ?? 0) + experienceGain }
      : contact),
    tournaments: {
      ...state.tournaments,
      firstSchoolTournamentMonth: state.tournaments.firstSchoolTournamentMonth ??
        (resolvedResult.level === "school" ? state.school.currentMonth : undefined),
      results: compactDetailedTournamentResults([
        ...state.tournaments.results,
        resolvedResult,
      ]),
      ...(resolvedResult.level === "chronicles" ? {} : {
        qualification,
        immuneContactIds: qualification?.contactIds ?? [],
      }),
      ordinaryVictoryAchieved:
        state.tournaments.ordinaryVictoryAchieved || ordinaryTournamentWon,
      championsVictoryCurrentSchool:
        state.tournaments.championsVictoryCurrentSchool || championOwned,
      academyTitlesCurrentSchool:
        (state.tournaments.academyTitlesCurrentSchool ?? 0) + (academyOwned ? 1 : 0),
      nationalTitlesCurrentSchool:
        (state.tournaments.nationalTitlesCurrentSchool ?? 0) + (nationalOwned ? 1 : 0),
      ...(state.tournaments.chroniclesVictoryCurrentSchool || chroniclesOwned
        ? { chroniclesVictoryCurrentSchool: true }
        : {}),
      chronicles: chroniclesKeyEarned
        ? {
            ...state.tournaments.chronicles,
            unlocked: true,
            keys: state.tournaments.chronicles.keys + 1,
          }
        : state.tournaments.chronicles,
    },
  };
  nextState = addCareer(nextState, {
    nationalTitles: nationalOwned ? 1 : 0,
    championsWins: championOwned ? 1 : 0,
    chroniclesWins: chroniclesOwned ? 1 : 0,
  });
  nextState = unlockGadgetSectorFromTournamentResult(
    nextState,
    resolvedResult,
    now,
  );
  nextState = unlockReptileFromTournamentResult(nextState, resolvedResult, now);
  nextState = creditTournamentRewards(nextState, resolvedResult, now);
  const label = TOURNAMENT_DEFINITIONS[resolvedResult.level].label;
  nextState = resolveTournamentSecrets(nextState, resolvedResult.secretLegendaryDefeatedIds, label, now);
  nextState = createChroniclesVictoryChallenge(nextState, resolvedResult, now);
  if (chroniclesKeyEarned) {
    nextState = addMessage(
      nextState,
      now + 1,
      "La chiave delle Chronicles",
      "Arena e Stile nella stessa Champion's Arena: la porta è aperta. La chiave non scade, usala quando vuoi dalla scheda Chronicles.",
      "positive",
      "focused",
      "tournaments",
    );
  }
  const rewardEuros = resolvedResult.rewards.reduce(
    (total, reward) => total + reward.euros,
    0,
  );
  const rewardDetails = resolvedResult.rewards
    .map(describeTournamentRewardBonus)
    .filter((description) => description !== "Nessun bonus aggiuntivo");
  return addMessage(
    nextState,
    now,
    `${label} completato`,
    `${participatingOwnedIds.size === 1 ? "Uno dei nostri" : `${participatingOwnedIds.size} dei nostri`} in gara.` +
      (rewardEuros > 0 || rewardDetails.length > 0
        ? ` Si torna a casa con ${formatList([...(rewardEuros > 0 ? [formatCurrency(rewardEuros)] : []), ...rewardDetails])}.`
        : ""),
    qualification || championOwned || chroniclesOwned ? "positive" : "neutral",
    "focused",
    "tournaments",
  );
}

export function didSchoolEarnChroniclesKey(result: TournamentResult): boolean {
  if (result.level !== "champions") return false;
  const arenaWinner = result.participants.find(
    (participant) => participant.id === result.arenaRanking[0],
  );
  const styleWinner = result.participants.find(
    (participant) => participant.id === result.styleRanking[0],
  );
  return Boolean(arenaWinner?.ownedContactId && styleWinner?.ownedContactId);
}

export function didSchoolWinOrdinaryTournament(result: TournamentResult): boolean {
  if (result.level === "school" || result.level === "chronicles") return false;
  const arenaWinner = result.participants.find(
    (participant) => participant.id === result.arenaRanking[0],
  );
  const styleWinner = result.participants.find(
    (participant) => participant.id === result.styleRanking[0],
  );
  return Boolean(arenaWinner?.ownedContactId || styleWinner?.ownedContactId);
}

export function startChroniclesTournament(
  state: GameState,
  contactIds: readonly string[],
  now: number,
): GameState {
  const uniqueIds = [...new Set(contactIds)];
  const chronicles = state.tournaments.chronicles;
  if (
    !chronicles.unlocked ||
    chronicles.keys <= 0 ||
    chronicles.activeChallenge ||
    uniqueIds.length !== GAME_CONFIG.chroniclesTeamSize
  ) return state;
  const eligibleById = new Map(
    getEligibleSchoolContacts(state).map((contact) => [contact.id, contact]),
  );
  const team = uniqueIds.flatMap((id) => {
    const contact = eligibleById.get(id);
    return contact ? [contact] : [];
  });
  if (team.length !== GAME_CONFIG.chroniclesTeamSize) return state;

  const paidState: GameState = {
    ...state,
    tournaments: {
      ...state.tournaments,
      chronicles: { ...chronicles, keys: chronicles.keys - 1 },
    },
  };
  const season = getGameYear(state.school.currentMonth);
  const simulation = simulateTournament(paidState, "chronicles", season, now, team);
  return applyTournamentResult(
    paidState,
    { ...simulation.result, chroniclesDuels: [] },
    simulation.nextSeed,
    now,
  );
}

export function processTournamentAtMonthEnd(
  current: GameState,
  absoluteMonth: number,
  now: number,
): GameState {
  // The 8th athlete may earn Forma 1 in the December tick itself: Tornei opens before the check.
  const state = unlockTournamentsIfEligible(current, now);
  if (!isGameAreaUnlocked("tournaments", state)) return state;
  const level = LEVEL_BY_CALENDAR_MONTH[getCalendarMonth(absoluteMonth)];
  if (!level) return state;
  const season = getTournamentSeason(level, absoluteMonth);
  if (season < 1) return state;
  if (
    state.tournaments.results.some((result) => result.level === level && result.season === season) ||
    state.tournaments.missedTournaments.some((entry) => entry.level === level && entry.season === season)
  ) return state;

  if (level === "school") {
    const eligible = getEligibleSchoolContacts(state);
    if (eligible.length < GAME_CONFIG.tournamentMinimumMembers) {
      return recordMissedTournament(state, level, season, "insufficient-members", now);
    }
    const simulation = simulateTournament(state, level, season, now, eligible);
    return applyTournamentResult(state, simulation.result, simulation.nextSeed, now);
  }

  const qualification = state.tournaments.qualification;
  if (!qualification || qualification.level !== level || qualification.season !== season) {
    return recordMissedTournament(state, level, season, "not-qualified", now);
  }
  const contactsById = new Map(state.contacts.map((contact) => [contact.id, contact]));
  const ownedContacts = qualification.contactIds.flatMap((id) => {
    const contact = contactsById.get(id);
    return contact?.status === "enrolled" ? [contact] : [];
  });
  const vacantQualificationContactIds = qualification.contactIds.filter(
    (id) => contactsById.get(id)?.status !== "enrolled",
  );
  const options = { vacantQualificationContactIds };
  const simulation = isAcademyTappaOpen(state) || level !== "academy"
    ? simulateTournament(state, level, season, now, ownedContacts, options)
    : simulateWithoutSchoolTitle(state, level, season, now, ownedContacts, options);
  return applyTournamentResult(state, simulation.result, simulation.nextSeed, now);
}

const QUIET_REDRAWS = 12;
const MAX_REDRAWS = 200;

/**
 * Before the Accademico tappa (10/10/2026, first school only) the school never
 * takes a title at the Accademico nor a place at the Nazionale, and nothing says
 * so: the draw is quietly repeated until both titles and every qualification go
 * to other schools. Only a school that keeps winning gets a hidden handicap,
 * inside the matches alone. With no qualifier the Nazionale is closed too.
 */
function simulateWithoutSchoolTitle(
  state: GameState,
  level: TournamentLevel,
  season: number,
  now: number,
  ownedContacts: readonly Contact[],
  options: { vacantQualificationContactIds: string[] },
): ReturnType<typeof simulateTournament> {
  let seeded = state;
  let simulation = simulateTournament(seeded, level, season, now, ownedContacts, options);
  // ponytail: plain redraw loop; after MAX_REDRAWS the last draw stands (never reached in practice).
  for (let attempt = 1; attempt <= MAX_REDRAWS && schoolTakesTitle(simulation.result); attempt += 1) {
    seeded = { ...seeded, randomSeed: simulation.nextSeed };
    const ownedHandicap = attempt < QUIET_REDRAWS ? undefined : attempt < QUIET_REDRAWS * 2 ? 0.5 : 0.05;
    simulation = simulateTournament(seeded, level, season, now, ownedContacts, { ...options, ownedHandicap });
  }
  return simulation;
}

function schoolTakesTitle(result: TournamentResult): boolean {
  const byId = new Map(result.participants.map((participant) => [participant.id, participant]));
  return [result.arenaRanking[0], result.styleRanking[0]]
    .some((id) => Boolean(byId.get(id)?.ownedContactId)) ||
    result.qualifiers.some((qualifier) => qualifier.ownedContactId);
}
