import { addLegendaryEncounter, addLegendaryEnrollment } from "./contacts";
import { SECRET_LEGENDARIES } from "../content/secretLegendaries";
import { recruitCollaborator } from "./collaboratorFlow";
import { GAME_CONFIG } from "./config";
import { getAvailableChroniclesLegendaryIds } from "./legendaryAvailability";
import { nextRandom } from "./random";
import { createSecretLegendaryContact } from "./secretLegendaryRoster";
import { closeOrdinaryRecruitment, syncLegendaryForms } from "./tournamentRecruitment";
import { addMessage } from "./stateUpdates";
import type {
  ChroniclesChallenge,
  ChroniclesDuelResult,
  GameState,
  RockPaperScissorsChoice,
  SecretLegendaryId,
  TournamentDiscipline,
  TournamentResult,
} from "./types";

const CHOICES: readonly RockPaperScissorsChoice[] = ["rock", "paper", "scissors"];

function schoolWon(
  result: TournamentResult,
  discipline: TournamentDiscipline,
): boolean {
  const ranking = discipline === "arena" ? result.arenaRanking : result.styleRanking;
  const winner = result.participants.find((participant) => participant.id === ranking[0]);
  return Boolean(winner?.ownedContactId);
}

function selectNextLegendary(
  state: GameState,
  previous?: ChroniclesDuelResult,
): { id?: SecretLegendaryId; randomSeed: number } {
  const candidates = getAvailableChroniclesLegendaryIds(state);
  if (previous?.legendaryWins === 2 && candidates.includes(previous.legendaryId)) {
    return { id: previous.legendaryId, randomSeed: state.randomSeed };
  }
  const available = candidates
    .filter((id) => id !== previous?.legendaryId)
    .map((id) => ({
      id,
      strength: (SECRET_LEGENDARIES[id].tournament[0] + SECRET_LEGENDARIES[id].tournament[1]) / 2,
    }))
    .sort((left, right) => left.strength - right.strength);
  if (available.length === 0) return { randomSeed: state.randomSeed };
  const weakestBand = available.filter(
    (candidate) => candidate.strength <= available[0].strength + 1,
  );
  const [roll, randomSeed] = nextRandom(state.randomSeed);
  return {
    id: weakestBand[Math.floor(roll * weakestBand.length)].id,
    randomSeed,
  };
}

function createChallenge(
  state: GameState,
  tournamentResultId: string,
  disciplines: readonly TournamentDiscipline[],
  previous?: ChroniclesDuelResult,
): GameState {
  const selected = disciplines.length ? selectNextLegendary(state, previous) : undefined;
  if (!selected?.id) {
    return {
      ...state,
      tournaments: {
        ...state.tournaments,
        chronicles: { ...state.tournaments.chronicles, activeChallenge: undefined },
      },
    };
  }
  const activeChallenge: ChroniclesChallenge = {
    legendaryId: selected.id,
    tournamentResultId,
    discipline: disciplines[0],
    queuedDisciplines: [...disciplines.slice(1)],
    playerWins: 0,
    legendaryWins: 0,
    hands: [],
  };
  return {
    ...state,
    randomSeed: selected.randomSeed,
    legendaryCollaborators: {
      ...state.legendaryCollaborators,
      encounteredProfileIds: [...new Set([
        ...state.legendaryCollaborators.encounteredProfileIds,
        selected.id,
      ])],
    },
    tournaments: {
      ...state.tournaments,
      chronicles: { ...state.tournaments.chronicles, activeChallenge },
    },
  };
}

/** Repair only the pending challenge, without replaying a saved win or its rewards. */
export function reconcileChroniclesChallenge(state: GameState): GameState {
  const challenge = state.tournaments.chronicles.activeChallenge;
  if (!challenge) return state;
  const result = state.tournaments.results.find((entry) => entry.id === challenge.tournamentResultId);
  const previous = result?.chroniclesDuels?.at(-1);
  const repeatedWin = previous?.playerWins === 2 && previous.legendaryId === challenge.legendaryId;
  if (!repeatedWin && challenge.hands.length > 0) return state;
  if (!repeatedWin && getAvailableChroniclesLegendaryIds(state).includes(challenge.legendaryId)) return state;
  return createChallenge(state, challenge.tournamentResultId, [
    challenge.discipline, ...challenge.queuedDisciplines,
  ], previous);
}

export function createChroniclesVictoryChallenge(
  state: GameState,
  result: TournamentResult,
  now: number,
): GameState {
  if (result.level !== "chronicles") return state;
  const disciplines = (["arena", "style"] as const).filter((discipline) =>
    schoolWon(result, discipline)
  );
  if (disciplines.length === 0) return state;
  const challenged = createChallenge(state, result.id, disciplines);
  const active = challenged.tournaments.chronicles.activeChallenge;
  if (!active) return challenged;
  const profile = SECRET_LEGENDARIES[active.legendaryId];
  return addMessage(
    challenged,
    now,
    `Sfida a ${profile.firstName} ${profile.lastName}`,
    `${disciplines.length === 2 ? "Arena e Stile vinte" : disciplines[0] === "arena" ? "Arena vinta" : "Stile vinto"} nelle Chronicles. Hai diritto a ${disciplines.length === 1 ? "una sfida" : "due sfide"}. Vinci due mani per reclutare ${profile.firstName}.`,
    "positive",
    "focused",
    "tournaments",
  );
}

function handOutcome(
  player: RockPaperScissorsChoice,
  legendary: RockPaperScissorsChoice,
): "player" | "legendary" | "draw" {
  if (player === legendary) return "draw";
  if (
    (player === "rock" && legendary === "scissors") ||
    (player === "paper" && legendary === "rock") ||
    (player === "scissors" && legendary === "paper")
  ) return "player";
  return "legendary";
}

function enrollLegendary(
  state: GameState,
  id: SecretLegendaryId,
  now: number,
): GameState {
  const existing = state.contacts.find((contact) => contact.secretLegendaryId === id);
  const alreadyEnrolled = existing?.status === "enrolled";
  const contact = {
    ...createSecretLegendaryContact(state, id, now, "enrolled"),
    enrolledMonth: alreadyEnrolled ? existing.enrolledMonth : state.school.currentMonth,
  };
  const newMembers = alreadyEnrolled ? 0 : 1;
  const activeMembers = state.school.activeMembers + newMembers;
  const progress = state.network.secretLegendaries[id] ?? {
    status: "external" as const,
    defeats: 0,
    failedTrials: 0,
  };
  const enrolled: GameState = {
    ...state,
    contacts: existing
      ? state.contacts.map((candidate) => candidate.id === existing.id ? contact : candidate)
      : [...state.contacts, contact],
    school: {
      ...state.school,
      activeMembers,
      peakActiveMembers: Math.max(state.school.peakActiveMembers, activeMembers),
      fame: state.school.fame + newMembers + GAME_CONFIG.chroniclesLegendaryFameReward,
    },
    unlocks: {
      ...state.unlocks,
      upgrades: true,
      collaborators: true,
    },
    statistics: {
      ...state.statistics,
      contactsAcquired: state.statistics.contactsAcquired + (existing ? 0 : 1),
      membersEnrolled: state.statistics.membersEnrolled + newMembers,
    },
    legendaryCollaborators: addLegendaryEnrollment(
      addLegendaryEncounter(state.legendaryCollaborators, id),
      id,
    ),
    network: {
      ...state.network,
      secretLegendaries: {
        ...state.network.secretLegendaries,
        [id]: { ...progress, status: "enrolled", enrolledContactId: contact.id },
      },
    },
  };
  const cleaned = closeOrdinaryRecruitment(enrolled, contact, now);
  return alreadyEnrolled ? syncLegendaryForms(cleaned, contact) : recruitCollaborator(cleaned, contact, now);
}

export function playChroniclesHand(
  state: GameState,
  choice: RockPaperScissorsChoice,
  now: number,
): GameState {
  const challenge = state.tournaments.chronicles.activeChallenge;
  if (!challenge || !CHOICES.includes(choice)) return state;
  const [roll, randomSeed] = nextRandom(state.randomSeed);
  const legendaryChoice = CHOICES[Math.floor(roll * CHOICES.length)];
  const outcome = handOutcome(choice, legendaryChoice);
  const playerWins = challenge.playerWins + (outcome === "player" ? 1 : 0);
  const legendaryWins = challenge.legendaryWins + (outcome === "legendary" ? 1 : 0);
  const lastHand = { playerChoice: choice, legendaryChoice, outcome };
  const updatedChallenge: ChroniclesChallenge = {
    ...challenge,
    playerWins,
    legendaryWins,
    hands: [...challenge.hands, lastHand],
  };
  let nextState: GameState = {
    ...state,
    randomSeed,
    tournaments: {
      ...state.tournaments,
      chronicles: { ...state.tournaments.chronicles, activeChallenge: updatedChallenge },
    },
  };
  if (playerWins < 2 && legendaryWins < 2) return nextState;

  const duel = {
    legendaryId: challenge.legendaryId,
    discipline: challenge.discipline,
    playerWins,
    legendaryWins,
    lastHand,
  };
  nextState.tournaments.results = state.tournaments.results.map((result) =>
    result.id === challenge.tournamentResultId
      ? { ...result, chroniclesDuels: [...(result.chroniclesDuels ?? []), duel] }
      : result
  );
  const queued = challenge.queuedDisciplines;
  const profile = SECRET_LEGENDARIES[challenge.legendaryId];
  nextState = createChallenge(
    playerWins >= 2 ? enrollLegendary(nextState, challenge.legendaryId, now) : nextState,
    challenge.tournamentResultId,
    queued,
    duel,
  );
  if (playerWins >= 2) {
    return addMessage(
      nextState,
      now,
      `${profile.firstName} ${profile.lastName} entra nella scuola`,
      `Sfida vinta, +${GAME_CONFIG.chroniclesLegendaryFameReward} Fama. Da oggi è atleta e collaboratore, per sempre.`,
      "positive",
      "focused",
      "tournaments",
    );
  }

  const next = nextState.tournaments.chronicles.activeChallenge;
  if (queued.length && next?.legendaryId !== challenge.legendaryId) {
    return addMessage(
      nextState,
      now,
      "Sfida di Arena persa",
      next ? "Il titolo di Stile ti dà una sfida contro un altro Leggendario."
        : "Non ci sono altri Leggendari disponibili.",
      "neutral",
      "focused",
      "tournaments",
    );
  }
  return addMessage(
    nextState,
    now,
    queued.length > 0
      ? `${profile.firstName} ${profile.lastName}: secondo tentativo`
      : `${profile.firstName} ${profile.lastName} resta indipendente`,
    queued.length > 0
      ? "Hai perso la prima sfida. Il titolo di Stile ti dà diritto alla rivincita, con il punteggio che riparte da zero."
      : "Tentativi finiti. Ci si rivede alle prossime Chronicles.",
    queued.length > 0 ? "positive" : "neutral",
    "focused",
    "tournaments",
  );
}
