import { withFunds } from "./fundsHistory";
import { getFundsGainMultiplier } from "../content/upgrades";
import { recordIncomeBySource } from "./membershipEconomy";
import { addCareer } from "./career";
import { currentSuperbaEdition } from "./superbaHistory";
import { getContactBaseStats } from "./athleteStats";
import { getCalendarMonth } from "./calendar";
import { applyEquipmentWear } from "./equipment";
import {
  getReptileBaseResa,
  isJuly,
  isReptilePreparationComplete,
  processReptilePreparation,
} from "./reptilePreparation";
import { simulateReptileTournament } from "./reptileSimulation";
import { discoverCourseXFromSuperbaVictory, getReptileTournamentName, SUPERBA_COPY } from "./reptileUnlock";
import { resolveSecretLegendaryDefeat } from "./tournamentFlow";
import { addMessage } from "./stateUpdates";
import type {
  GameState,
  ReptileTeam,
  ReptileTournamentResult,
} from "./types";

/** All bars full, it is July and no Reptile was held this July: the tournament runs. */
export function holdReptileTournamentIfDue(state: GameState, now: number): GameState {
  const reptile = state.tournaments.reptile;
  const edition = reptile.activeEdition;
  if (
    !edition ||
    !isReptilePreparationComplete(edition) ||
    !isJuly(state.school.currentMonth) ||
    reptile.lastTournamentMonth === state.school.currentMonth
  ) return state;
  const simulation = simulateReptileTournament(state, now);
  if (!simulation) return state;
  return applyReptileResult({ ...state, randomSeed: simulation.nextSeed }, simulation.result, now);
}

/** One tick of Reptile: bars fill, then the tournament if it is due. */
export function processReptile(state: GameState, now: number): GameState {
  return holdReptileTournamentIfDue(processReptilePreparation(state, now), now);
}

export function processReptileCalendarTransition(state: GameState, now: number): GameState {
  const edition = state.tournaments.reptile.activeEdition;
  let nextState = state;
  if (
    edition &&
    edition.minigame.status === "ready" &&
    !edition.juneReminderSent &&
    getCalendarMonth(state.school.currentMonth) === 6
  ) {
    const reminder = getReptileBaseResa(edition) === 100
      ? "La preparazione è al massimo. Puoi allenarti con gli imprevisti senza consumare il tentativo."
      : "Hai ancora un tentativo per migliorare la preparazione. Controlla i settori e la resa prevista prima di giocare.";
    nextState = addMessage({
      ...state,
      tournaments: {
        ...state.tournaments,
        reptile: {
          ...state.tournaments.reptile,
          activeEdition: { ...edition, juneReminderSent: true },
        },
      },
    }, now, "La giornata degli imprevisti aspetta", `${getReptileTournamentName(state)} · ${reminder}`, "neutral", "focused", "tournaments");
  }
  return holdReptileTournamentIfDue(nextState, now);
}

/** Permanent Arena and Stile increase for each athlete of a home pair. */
export function getReptileAthleteBonus(result: ReptileTournamentResult, teamId: string): number {
  const place = result.podiumTeamIds.indexOf(teamId);
  if (place >= 0) return 5 - place;
  return result.top16TeamIds.includes(teamId) ? 1 : 0;
}

function getHomeAthleteBonusByContactId(
  result: ReptileTournamentResult,
): Map<string, number> {
  const bonuses = new Map<string, number>();
  for (const team of result.teams) {
    if (!team.home) continue;
    const bonus = getReptileAthleteBonus(result, team.id);
    if (!bonus) continue;
    for (const { ownedContactId } of team.athletes) {
      if (ownedContactId) bonuses.set(ownedContactId, Math.max(bonuses.get(ownedContactId) ?? 0, bonus));
    }
  }
  return bonuses;
}

function getDefeatedSecretLegendaryIds(result: ReptileTournamentResult): string[] {
  const teamsById = new Map(result.teams.map((team) => [team.id, team]));
  const defeated = new Set<string>();
  for (const match of result.matches) {
    const winner = teamsById.get(match.winnerId);
    if (!winner?.home) continue;
    const loserId = match.winnerId === match.teamAId ? match.teamBId : match.teamAId;
    for (const athlete of teamsById.get(loserId)?.athletes ?? []) {
      if (athlete.secretLegendaryId) defeated.add(athlete.secretLegendaryId);
    }
  }
  return [...defeated];
}

export function applyReptileResult(
  state: GameState,
  result: ReptileTournamentResult,
  now: number,
): GameState {
  const bonuses = getHomeAthleteBonusByContactId(result);
  const participatingHomeIds = new Set(
    result.teams.filter((team) => team.home).flatMap((team) =>
      team.athletes.flatMap((athlete) => athlete.ownedContactId ? [athlete.ownedContactId] : []),
    ),
  );
  const winner = result.teams.find((team) => team.id === result.podiumTeamIds[0])!;
  const schoolWon = winner.home;
  const gadgetEarned = result.economy.gadgetGross * getFundsGainMultiplier(state.upgrades);
  let nextState: GameState = {
    ...state,
    contacts: state.contacts.map((contact) => {
      const bonus = bonuses.get(contact.id) ?? 0;
      if (!participatingHomeIds.has(contact.id) && bonus <= 0) return contact;
      const base = getContactBaseStats(contact);
      return {
        ...contact,
        arenaBase: base.arena + bonus,
        styleBase: base.style + bonus,
        tournamentExperience: (contact.tournamentExperience ?? 0) +
          (participatingHomeIds.has(contact.id) ? 1 : 0),
      };
    }),
    school: {
      ...withFunds(state.school, state.school.euros + gadgetEarned, "Reptile · Vendite Gadget"),
      followers: state.school.followers + result.economy.followersGained,
    },
    equipment: applyEquipmentWear(
      state.equipment,
      result.economy.swordWear,
      result.economy.usedSchoolSwords,
    ),
    statistics: {
      ...recordIncomeBySource(state.statistics, { reptile: gadgetEarned }),
      eurosEarned: state.statistics.eurosEarned + gadgetEarned,
      socialFollowersGained:
        state.statistics.socialFollowersGained + result.economy.followersGained,
      eventsCompleted: state.statistics.eventsCompleted + 1,
    },
    tournaments: {
      ...state.tournaments,
      reptile: {
        ...state.tournaments.reptile,
        fameXp: result.economy.fameAfter,
        victories: state.tournaments.reptile.victories + (schoolWon ? 1 : 0),
        lastTournamentMonth: state.school.currentMonth,
        activeEdition: undefined,
        latestRecap: { ...result, economy: { ...result.economy, gadgetEarned } },
        unseenRecap: true,
        hall: [...state.tournaments.reptile.hall, {
          schoolYear: result.schoolYear,
          teamId: winner.id,
          home: schoolWon,
          schoolName: winner.schoolName,
          athleteNames: winner.athletes.map(
            (athlete) => `${athlete.firstName} ${athlete.lastName}`,
          ) as [string, string],
          ...(result.superba ? { superba: true, logoYear: currentSuperbaEdition(state).year } : {}),
        }],
      },
    },
  };
  nextState = addCareer(nextState, { reptileWins: schoolWon ? 1 : 0 });
  for (const id of getDefeatedSecretLegendaryIds(result)) {
    nextState = resolveSecretLegendaryDefeat(nextState, id as Parameters<typeof resolveSecretLegendaryDefeat>[1], now);
  }
  const tournamentName = result.superba ? "Torneo della Superba" : "Torneo Reptile";
  nextState = addMessage(
    nextState,
    now,
    `${tournamentName} completato`,
    `${result.teamCount} squadre si sono sfidate nelle nostre arene. Resa ${result.resa}, +${result.economy.followersGained} follower, Fama ${result.economy.fameDelta >= 0 ? "+" : ""}${result.economy.fameDelta}.${result.economy.missingSwords > 0 ? ` Mancavano ${result.economy.missingSwords} spade: si è visto.` : ""}`,
    schoolWon ? "positive" : "neutral",
    "focused",
    "tournaments",
  );
  if (result.superba && schoolWon) nextState = discoverCourseXFromSuperbaVictory(nextState, now);
  // The first victory turns the Open, for good, into the Torneo della Superba (14/10/2026;
  // it was Reptile Fama level 1). The name changes, not the difficulty.
  if (!nextState.network.superbaTournament && schoolWon) {
    nextState = addMessage(
      { ...nextState, network: { ...nextState.network, superbaTournament: true } },
      now,
      SUPERBA_COPY.title,
      SUPERBA_COPY.body,
      "positive",
      "focused",
      "tournaments",
    );
  }
  return nextState;
}

export function dismissReptileRecap(state: GameState): GameState {
  if (!state.tournaments.reptile.unseenRecap) return state;
  return {
    ...state,
    tournaments: {
      ...state.tournaments,
      reptile: { ...state.tournaments.reptile, unseenRecap: false },
    },
  };
}

export function getReptileWinner(result: ReptileTournamentResult): ReptileTeam {
  return result.teams.find((team) => team.id === result.podiumTeamIds[0])!;
}
