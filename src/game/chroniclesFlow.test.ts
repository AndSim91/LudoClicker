import { describe, expect, it } from "vitest";
import {
  SECRET_LEGENDARIES,
  getChroniclesLegendaryIds,
  getSecretLegendaryForms,
} from "../content/secretLegendaries";
import { addAdminMembers } from "./adminFlow";
import {
  createChroniclesVictoryChallenge,
  playChroniclesHand,
} from "./chroniclesFlow";
import { GAME_CONFIG } from "./config";
import { createInitialState } from "./initialState";
import { exportGame, importGame, loadGame } from "./save";
import { isValidGameState } from "./saveValidation";
import { nextRandom } from "./random";
import { createSecretLegendaryContact } from "./secretLegendaryRoster";
import { processScheduledTrialStarts, resolveTrial } from "./trialFlow";
import {
  applyTournamentResult,
  didSchoolEarnChroniclesKey,
  startChroniclesTournament,
} from "./tournamentFlow";
import {
  getEligibleSchoolContacts,
  simulateTournament,
} from "./tournamentSimulation";
import type {
  GameState,
  RockPaperScissorsChoice,
  TournamentResult,
} from "./types";

const CHOICES: readonly RockPaperScissorsChoice[] = ["rock", "paper", "scissors"];

function teamState(): GameState {
  const initial = addAdminMembers(createInitialState(1_000, "Manager"), 6);
  return {
    ...initial,
    contacts: initial.contacts.map((contact) => contact.status === "enrolled"
      ? { ...contact, forms: ["form-1" as const] }
      : contact),
  };
}

function ownedFirst(
  result: TournamentResult,
  arena: boolean,
  style: boolean,
): TournamentResult {
  const owned = result.participants.find((participant) => participant.ownedContactId)!;
  const external = result.participants.find((participant) => !participant.ownedContactId)!;
  const moveFirst = (ranking: string[], id: string) => [id, ...ranking.filter((entry) => entry !== id)];
  return {
    ...result,
    arenaRanking: moveFirst(result.arenaRanking, arena ? owned.id : external.id),
    styleRanking: moveFirst(result.styleRanking, style ? owned.id : external.id),
  };
}

function counterChoice(seed: number, shouldWin: boolean): RockPaperScissorsChoice {
  const legendary = CHOICES[Math.floor(nextRandom(seed)[0] * CHOICES.length)];
  const winning: Record<RockPaperScissorsChoice, RockPaperScissorsChoice> = {
    rock: "paper",
    paper: "scissors",
    scissors: "rock",
  };
  const losing: Record<RockPaperScissorsChoice, RockPaperScissorsChoice> = {
    rock: "scissors",
    paper: "rock",
    scissors: "paper",
  };
  return shouldWin ? winning[legendary] : losing[legendary];
}

function playDecisiveMatch(state: GameState, shouldWin: boolean): GameState {
  let next = state;
  for (let hand = 0; hand < 2; hand += 1) {
    next = playChroniclesHand(next, counterChoice(next.randomSeed, shouldWin), 20_000 + hand);
  }
  return next;
}

describe("Chronicles tournament", () => {
  it("fields every available schoolless Legendary and keeps their average 20% above NPCs", () => {
    const state = teamState();
    const simulation = simulateTournament(
      state,
      "chronicles",
      1,
      10_000,
      getEligibleSchoolContacts(state),
    );
    const secrets = simulation.result.participants.filter(
      (participant) => participant.secretLegendaryId,
    );
    const generated = simulation.result.participants.filter(
      (participant) => !participant.ownedContactId && !participant.secretLegendaryId,
    );
    const average = (values: number[]) => values.reduce((total, value) => total + value, 0) / values.length;

    expect(simulation.result.participants).toHaveLength(64);
    expect(secrets.map((participant) => participant.secretLegendaryId).sort())
      .toEqual([...getChroniclesLegendaryIds()].sort());
    const catalogue = getChroniclesLegendaryIds().map((id) => SECRET_LEGENDARIES[id].tournament);
    expect(average(secrets.map((participant) => participant.arenaPreparation)))
      .toBeCloseTo(average(catalogue.map(([arena]) => arena)), 6);
    expect(average(secrets.map((participant) => participant.stylePreparation)))
      .toBeCloseTo(average(catalogue.map(([, style]) => style)), 6);
    expect(average(generated.map((participant) => participant.arenaPreparation)))
      .toBeGreaterThan(950);
    expect(average(generated.map((participant) => participant.arenaPreparation)))
      .toBeLessThan(1_050);
    expect(simulation.result.secretLegendaryDefeatedIds).toEqual([]);
    expect(secrets.find((participant) => participant.secretLegendaryId === "lorenzo-ferrario"))
      .toMatchObject({ arenaPreparation: 1_500, stylePreparation: 1_500, numericForms: 7 });
    expect(generated.every((participant) => participant.numericForms === 7 && participant.experience >= 15)).toBe(true);
  });

  it("removes a recruited unique Legendary from later fields", () => {
    const initial = teamState();
    const state = {
      ...initial,
      network: {
        ...initial.network,
        secretLegendaries: {
          ...initial.network.secretLegendaries,
          "debora-girelli": {
            ...initial.network.secretLegendaries["debora-girelli"],
            status: "enrolled" as const,
          },
        },
      },
    };
    const result = simulateTournament(
      state,
      "chronicles",
      1,
      10_000,
      getEligibleSchoolContacts(state),
    ).result;

    expect(result.participants.some(
      (participant) => participant.secretLegendaryId === "debora-girelli",
    )).toBe(false);
  });

  it("consumes one key only for a valid manually selected team of six", () => {
    const initial = teamState();
    const state = {
      ...initial,
      tournaments: {
        ...initial.tournaments,
        chronicles: { unlocked: true, keys: 1 },
      },
    };
    const ids = getEligibleSchoolContacts(state).map((contact) => contact.id);

    expect(startChroniclesTournament(state, ids.slice(0, 5), 10_000)).toBe(state);
    const started = startChroniclesTournament(state, ids, 10_000);
    expect(started.tournaments.chronicles.keys).toBe(0);
    expect(started.tournaments.results.at(-1)?.level).toBe("chronicles");
  });

  it("awards a key only when the same Champion's edition is won in both disciplines", () => {
    const state = teamState();
    const base = simulateTournament(state, "champions", 1, 10_000, getEligibleSchoolContacts(state)).result;

    expect(didSchoolEarnChroniclesKey(ownedFirst(base, true, true))).toBe(true);
    expect(didSchoolEarnChroniclesKey(ownedFirst(base, true, false))).toBe(false);
  });

  it("remembers a Chronicles title of the current school for the network rent", () => {
    const state = teamState();
    const base = simulateTournament(state, "chronicles", 1, 10_000, getEligibleSchoolContacts(state)).result;
    const won = applyTournamentResult(state, ownedFirst(base, false, true), state.randomSeed, 10_000);
    const lost = applyTournamentResult(state, ownedFirst(base, false, false), state.randomSeed, 10_000);

    expect(won.tournaments.chroniclesVictoryCurrentSchool).toBe(true);
    expect(lost.tournaments.chroniclesVictoryCurrentSchool).toBeUndefined();
  });
});

describe("Chronicles Legendary challenge", () => {
  function challengeState(arena: boolean, style: boolean, state = teamState()) {
    const result = ownedFirst(
      simulateTournament(state, "chronicles", 1, 10_000, getEligibleSchoolContacts(state)).result,
      arena,
      style,
    );
    state.tournaments.results = [result];
    return createChroniclesVictoryChallenge(state, result, 10_000);
  }

  function beforeRocchitelli() {
    const state = teamState();
    state.network.secretLegendaries["debora-girelli"].status = "enrolled";
    state.network.secretLegendaries["andrea-pini"].status = "enrolled";
    return state;
  }

  function enrollReturningRocchitelli(state: GameState, now: number) {
    const contact = createSecretLegendaryContact(state, "antonio-rocchitelli", now, "trialScheduled");
    const trial = {
      id: "ordinary-trial", contactId: contact.id, startsAt: now, resolvesAt: now + 1_000,
      resultSeed: 1, status: "scheduled" as const, equipmentUsed: 0,
    };
    return resolveTrial({
      ...state, contacts: [...state.contacts, contact], scheduledTrials: [trial],
    }, trial, trial.resolvesAt, 1);
  }

  it("skips a returning Rocchitelli in both the field and the duel, even with an outdated network", () => {
    const id = "antonio-rocchitelli";
    const returned = enrollReturningRocchitelli(beforeRocchitelli(), 2_000);
    expect(returned.network.secretLegendaries[id]).toMatchObject({
      status: "enrolled", enrolledContactId: returned.scheduledTrials[0].contactId,
    });

    returned.network.secretLegendaries[id] = { status: "external", defeats: 0, failedTrials: 0 };
    const challenged = challengeState(true, true, returned);
    expect(challenged.tournaments.results[0].participants.some((participant) =>
      participant.secretLegendaryId === id && !participant.ownedContactId
    )).toBe(false);
    expect(challenged.tournaments.chronicles.activeChallenge?.legendaryId).toBe("ugo-cesare-tonelli");
  });

  it("advances after a 2–1 win even if Rocchitelli joined while the challenge was active", () => {
    const initial = challengeState(true, true, beforeRocchitelli());
    const id = "antonio-rocchitelli";
    expect(initial.tournaments.chronicles.activeChallenge?.legendaryId).toBe(id);
    const behind = playChroniclesHand(initial, counterChoice(initial.randomSeed, false), 15_000);
    const returned = enrollReturningRocchitelli(behind, 16_000);
    const won = playDecisiveMatch(returned, true);

    expect(won.tournaments.chronicles.activeChallenge).toMatchObject({
      discipline: "style", legendaryId: "ugo-cesare-tonelli", playerWins: 0, legendaryWins: 0,
    });
    expect(won.tournaments.results[0].chroniclesDuels).toMatchObject([
      { discipline: "arena", legendaryId: id, playerWins: 2, legendaryWins: 1 },
    ]);
    expect(won.contacts.filter((person) => person.secretLegendaryId === id)).toHaveLength(1);
    expect(won.school.activeMembers).toBe(returned.school.activeMembers);
    expect(won.statistics.membersEnrolled).toBe(returned.statistics.membersEnrolled);
    expect(won.school.fame).toBe(returned.school.fame + GAME_CONFIG.chroniclesLegendaryFameReward);
  });

  it("closes a running trial on victory and repairs an old late rejection without paying again", () => {
    const state = teamState();
    const id = "debora-girelli";
    const contact = createSecretLegendaryContact(state, id, 2_000, "trialScheduled");
    contact.forms = [];
    state.contacts.push(contact);
    state.scheduledTrials.push({
      id: "ordinary", contactId: contact.id, startsAt: 3_000, resolvesAt: 30_000,
      resultSeed: 11, status: "scheduled",
    });
    const started = processScheduledTrialStarts(state, 4_000);
    const trial = started.scheduledTrials[0];
    expect(trial.equipmentUsed).toBe(1);
    const won = playDecisiveMatch(challengeState(true, true, started), true);
    expect(won.scheduledTrials).toHaveLength(0);
    expect(won.equipment.availableSwords).toBe(state.equipment.availableSwords);
    expect(resolveTrial(won, trial, trial.resolvesAt, 1)).toBe(won);
    expect(won.contacts.find((entry) => entry.id === contact.id)).toMatchObject({
      status: "enrolled", forms: getSecretLegendaryForms(id),
    });
    expect(won.collaborators.find((person) => person.contactId === contact.id)?.forms)
      .toEqual(getSecretLegendaryForms(id));
    expect(won.school.activeMembers).toBe(state.school.activeMembers + 1);
    const legacy = structuredClone(won);
    Object.assign(legacy.contacts.find((entry) => entry.id === contact.id)!, { status: "lost", forms: [] });
    legacy.collaborators.find((person) => person.contactId === contact.id)!.forms = [];
    const repaired = importGame(exportGame(legacy))!;
    expect(repaired.contacts.find((entry) => entry.id === contact.id)?.status).toBe("enrolled");
    expect(repaired.collaborators.find((person) => person.contactId === contact.id)?.forms)
      .toEqual(getSecretLegendaryForms(id));
    expect(repaired.school.activeMembers).toBe(won.school.activeMembers);
    expect(repaired.school.fame).toBe(won.school.fame);
    expect(repaired.statistics.membersEnrolled).toBe(won.statistics.membersEnrolled);
  });

  it("ends the double after winning against the last available Legendary", () => {
    const state = teamState();
    for (const id of getChroniclesLegendaryIds()) {
      if (id !== "lorenzo-ferrario") state.network.secretLegendaries[id].status = "enrolled";
    }
    const won = playDecisiveMatch(challengeState(true, true, state), true);
    expect(won.tournaments.chronicles.activeChallenge).toBeUndefined();
    expect(won.tournaments.results[0].chroniclesDuels).toMatchObject([
      { discipline: "arena", legendaryId: "lorenzo-ferrario", playerWins: 2 },
    ]);
  });

  it("repairs a saved rematch after a win without replaying the reward or consuming a key", () => {
    const initial = challengeState(true, true, beforeRocchitelli());
    const behind = playChroniclesHand(initial, counterChoice(initial.randomSeed, false), 15_000);
    const won = playDecisiveMatch(behind, true);
    const id = "antonio-rocchitelli";
    won.tournaments.chronicles.keys = 1;
    won.tournaments.chronicles.activeChallenge!.legendaryId = id;
    won.network.secretLegendaries[id] = { status: "external", defeats: 0, failedTrials: 0 };
    const raw = exportGame(won);
    localStorage.setItem("ludoclicker.save", raw);
    const loaded = loadGame(25_000);
    localStorage.removeItem("ludoclicker.save");
    for (const restored of [loaded, importGame(raw)!]) {
      expect(restored.tournaments.chronicles.activeChallenge).toMatchObject({
        discipline: "style", legendaryId: "ugo-cesare-tonelli", playerWins: 0, legendaryWins: 0,
      });
      expect(restored.tournaments.results[0].chroniclesDuels).toEqual(won.tournaments.results[0].chroniclesDuels);
      expect(restored.network.secretLegendaries[id]).toMatchObject({
        status: "enrolled", enrolledContactId: won.contacts.find((person) => person.secretLegendaryId === id)!.id,
      });
      expect(restored.tournaments.chronicles.keys).toBe(won.tournaments.chronicles.keys);
      expect(restored.school.fame).toBe(won.school.fame);
      expect(importGame(exportGame(restored))?.randomSeed).toBe(restored.randomSeed);
    }
  });

  it("starts from the weakest available Legendary and retries it with the second title", () => {
    const challenged = challengeState(true, true);
    expect(challenged.tournaments.chronicles.activeChallenge).toMatchObject({
      legendaryId: "debora-girelli",
      discipline: "arena",
      queuedDisciplines: ["style"],
    });

    const retried = playDecisiveMatch(challenged, false);
    expect(importGame(exportGame(retried))?.tournaments.chronicles).toEqual(retried.tournaments.chronicles);
    expect(retried.tournaments.chronicles.activeChallenge).toMatchObject({
      legendaryId: "debora-girelli",
      discipline: "style",
      queuedDisciplines: [],
      playerWins: 0,
      legendaryWins: 0,
      hands: [],
    });
  });

  it("keeps the decisive hands across a retry, validates saves and resets the recap on the next key", () => {
    const initial = challengeState(true, true);
    expect(isValidGameState(initial)).toBe(true);
    const retried = playDecisiveMatch(initial, false);
    expect(initial.tournaments.results[0].chroniclesDuels).toBeUndefined();
    const won = playDecisiveMatch(retried, true);
    expect(won.tournaments.results[0].chroniclesDuels).toMatchObject([
      { discipline: "arena", playerWins: 0, legendaryWins: 2, lastHand: { outcome: "legendary" } },
      { discipline: "style", playerWins: 2, legendaryWins: 0, lastHand: { outcome: "player" } },
    ]);
    const saved = JSON.parse(JSON.stringify(won));
    expect(isValidGameState(saved)).toBe(true);
    saved.tournaments.results[0].chroniclesDuels[0].lastHand.playerChoice = "unknown";
    expect(isValidGameState(saved)).toBe(false);

    won.tournaments.chronicles = { unlocked: true, keys: 1 };
    const ids = getEligibleSchoolContacts(won).slice(0, 6).map((person) => person.id);
    const next = startChroniclesTournament(won, ids, 30_000);
    expect(next.tournaments.results).toHaveLength(1);
    expect(next.tournaments.results[0].chroniclesDuels).toEqual([]);
  });

  it("recruits permanently, grants 500 bonus Fame and moves the second attempt forward", () => {
    const challenged = challengeState(true, true);
    const originalFame = challenged.school.fame;
    const won = playDecisiveMatch(challenged, true);
    const contact = won.contacts.find(
      (candidate) => candidate.secretLegendaryId === "debora-girelli",
    );

    expect(contact?.status).toBe("enrolled");
    expect(won.collaborators.some((collaborator) => collaborator.contactId === contact?.id)).toBe(true);
    expect(won.network.secretLegendaries["debora-girelli"].status).toBe("enrolled");
    expect(won.school.fame).toBe(
      originalFame + GAME_CONFIG.chroniclesLegendaryFameReward + 1,
    );
    expect(won.tournaments.chronicles.activeChallenge).toMatchObject({
      legendaryId: "andrea-pini",
      discipline: "style",
    });
    // She enters with her own base values, the Forms of the Chronicles and no experience.
    expect(contact).toMatchObject({ arenaBase: 126, styleBase: 140, tournamentExperience: 0 });
    expect(contact?.forms).toEqual(getSecretLegendaryForms("debora-girelli"));
  });

  it("ends a single-title attempt on loss and offers the same Legendary next time", () => {
    const challenged = challengeState(true, false);
    const lost = playDecisiveMatch(challenged, false);
    expect(lost.tournaments.chronicles.activeChallenge).toBeUndefined();

    const next = challengeState(true, false);
    expect(next.tournaments.chronicles.activeChallenge?.legendaryId)
      .toBe("debora-girelli");
  });
});
