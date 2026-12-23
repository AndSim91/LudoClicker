import { getDiscoveredLegendaryIds } from "../features/ludowiki/ludodexPresentation";
import { describe, expect, it } from "vitest";
import { getNewAchievementKeys } from "../content/achievements";
import { SPECIAL_COLLABORATORS } from "../content/specialCollaborators";
import { getSecretLegendaryForms } from "../content/secretLegendaries";
import { getTournamentReward } from "../content/tournaments";
import { addAdminMembers } from "./adminFlow";
import { GAME_CONFIG } from "./config";
import { finalizeEmail, resolveEmailOutcome, startNextCampaign } from "./emailFlow";
import { createInitialState } from "./initialState";
import { nextRandom } from "./random";
import { exportGame, importGame } from "./save";
import { isValidGameState } from "./saveValidation";
import { createSecretLegendaryContact } from "./secretLegendaryRoster";
import { getEligibleSchoolContacts } from "./tournamentSimulation";
import {
  compactTournamentHistory,
  didSchoolWinOrdinaryTournament,
  processTournamentAtMonthEnd,
  resolveSecretLegendaryDefeat,
  scheduleSecretLegendaryTrial,
  startChroniclesTournament,
} from "./tournamentFlow";
import {
  applyTournamentRewards,
  resolveTournamentRewardFallbacks,
} from "./tournamentRewardFlow";
import { getLegendaryEnrollmentChance, resolveTrial } from "./trialFlow";
import type { GameState, SpecialCollaboratorId, TournamentResult } from "./types";

function findSeed(predicate: (roll: number) => boolean): number {
  for (let seed = 1; seed < 100_000; seed += 1) {
    if (predicate(nextRandom(seed)[0])) return seed;
  }
  throw new Error("No deterministic seed found");
}

describe("tournament history retention", () => {
  it("records only Arena or Style victories from ordinary external tournaments", () => {
    const initial = createInitialState(1_000, "Manager");
    const owned = initial.contacts[0];
    const result = (level: TournamentResult["level"], ownedWinner: boolean): TournamentResult => ({
      id: `result-${level}`,
      level,
      season: 1,
      completedAt: 1_000,
      participants: [{
        id: "winner",
        ownedContactId: ownedWinner ? owned.id : undefined,
        firstName: "Ada",
        lastName: "Arena",
        schoolName: "Scuola",
        city: "Genova",
        rarity: "rare",
        numericForms: 1,
        experience: 0,
        arenaBase: 100,
        styleBase: 100,
        arenaPreparation: 100,
        stylePreparation: 100,
        condition: 1,
      }],
      matches: [],
      groupStandings: [],
      arenaRanking: ["winner"],
      styleRanking: ["winner"],
      arenaPodium: [],
      stylePodium: [],
      qualifiers: [],
      rewards: [],
      secretLegendaryDefeatedIds: [],
    });

    expect(didSchoolWinOrdinaryTournament(result("academy", true))).toBe(true);
    expect(didSchoolWinOrdinaryTournament(result("national", false))).toBe(false);
    expect(didSchoolWinOrdinaryTournament(result("school", true))).toBe(false);
    expect(didSchoolWinOrdinaryTournament(result("chronicles", true))).toBe(false);
  });

  it("does not process tournaments or notify the player before they are unlocked", () => {
    const initial = createInitialState(1_000, "Manager");

    const locked = processTournamentAtMonthEnd(initial, 12, 2_000);

    expect(locked).toBe(initial);
    expect(locked.tournaments.missedTournaments).toEqual([]);
    expect(locked.messages.some((message) => message.threadKey === "tournaments")).toBe(false);
  });

  it("keeps the latest two detailed seasons and bounds missed seasons", () => {
    const initial = createInitialState(1_000, "Manager");
    const result = (index: number): TournamentResult => ({
      id: `result-${index}`,
      level: "school",
      season: index,
      completedAt: index,
      participants: [],
      matches: [],
      groupStandings: [],
      arenaRanking: [],
      styleRanking: [],
      arenaPodium: [],
      stylePodium: [],
      qualifiers: [],
      rewards: [],
      secretLegendaryDefeatedIds: [],
    });
    const expanded = {
      ...initial,
      tournaments: {
        ...initial.tournaments,
        results: Array.from({ length: 30 }, (_, index) => result(index)),
        missedTournaments: Array.from({ length: 60 }, (_, season) => ({
          level: "school" as const,
          season,
          reason: "insufficient-members" as const,
        })),
        skippedSeasons: Array.from({ length: 60 }, (_, index) => index),
      },
    };

    const compacted = compactTournamentHistory(expanded);

    expect(compacted.tournaments.results.map((entry) => entry.id)).toEqual(["result-28", "result-29"]);
    expect(compacted.tournaments.missedTournaments).toHaveLength(
      GAME_CONFIG.recentMissedTournamentsLimit,
    );
    expect(compacted.tournaments.skippedSeasons[0]).toBe(12);
  });
});

describe("dynamic tournament qualification", () => {
  function createSchool(memberCount: number) {
    const initial = addAdminMembers(createInitialState(1_000, "Manager"), memberCount);
    return {
      ...initial,
      unlocks: { ...initial.unlocks, forms: true, tournaments: true },
      contacts: initial.contacts.map((contact) =>
        contact.status === "enrolled"
          ? { ...contact, forms: ["form-1" as const] }
          : contact,
      ),
    };
  }

  function circuitSchool(size: number): GameState {
    const school = createSchool(size);
    school.network.schoolCount = 1;
    school.tournaments.chronicles = { unlocked: true, keys: 2 };
    for (const contact of school.contacts) {
      if (contact.status === "enrolled") contact.arenaBase = contact.styleBase = 4_200;
    }
    return school;
  }

  function playMonth(state: GameState, month: number) {
    return processTournamentAtMonthEnd({
      ...state, school: { ...state.school, currentMonth: month },
    }, month, month * 1_000);
  }

  it.each([16, 18, 23])("preserves the delegation and immunity through Chronicles before month %i", (month) => {
    let state = circuitSchool(month === 16 ? 12 : 501);
    // At the Accademico only eight of our members can compete for twelve places.
    if (month === 18) {
      for (const contact of getEligibleSchoolContacts(state).slice(8)) contact.forms = [];
    }
    for (const source of [12, 16, 18]) {
      if (source < month) state = playMonth(state, source);
    }
    const result = state.tournaments.results.at(-1)!;
    const slots = month === 16 ? 6 : 12;
    const { arenaRanking, styleRanking } = result;
    const guaranteed = [arenaRanking[0], styleRanking.find((id) => id !== arenaRanking[0])!];
    const score = (id: string) => month === 23
      ? -result.seasonScores!.find((row) => row.participantId === id)!.total
      : arenaRanking.indexOf(id) + styleRanking.indexOf(id);
    const others = styleRanking.filter((id) => !guaranteed.includes(id)).sort((a, b) => score(a) - score(b));
    const qualified = [...guaranteed, ...others.slice(0, slots - 2)];
    const delegation = qualified.flatMap((id) =>
      result.participants.find((athlete) => athlete.id === id)!.ownedContactId ?? [],
    );
    const qualification = state.tournaments.qualification!;
    expect(qualification.slotCount).toBe(slots);
    expect(result.qualifiers.map((entry) => entry.participantId)).toEqual(qualified);
    expect(delegation.length).toBeGreaterThan(0);
    if (month === 18) expect(delegation.length).toBeLessThan(slots);
    expect(qualification.contactIds).toEqual(delegation);
    expect(state.tournaments.immuneContactIds).toEqual(delegation);
    state.school.currentMonth = month - 1;
    const team = getEligibleSchoolContacts(state).slice(0, 6).map((contact) => contact.id);
    const after = startChroniclesTournament(state, team, month * 1_000 - 100);
    expect(after.tournaments.results.at(-1)?.level).toBe("chronicles");
    expect(after.tournaments.qualification).toEqual(qualification);
    expect(after.tournaments.immuneContactIds).toEqual(delegation);
    expect(after.messages.some((message) => message.preview.includes("6 dei nostri in gara"))).toBe(true);

    const legacy = { ...after, tournaments: { ...after.tournaments, qualification: undefined, immuneContactIds: [] } };
    const restored = importGame(exportGame(legacy))!;
    expect(restored.tournaments.qualification).toEqual(qualification);
    expect(restored.tournaments.immuneContactIds).toEqual(delegation);
    expect(restored.school.euros).toBe(after.school.euros);
    const next = playMonth(restored, month);
    const destination = next.tournaments.results.at(-1)!;
    expect(destination.level).toBe(qualification.level);
    expect(destination.participants.flatMap((athlete) => athlete.ownedContactId ?? []).sort())
      .toEqual([...delegation].sort());
    expect(next.tournaments.missedTournaments).toHaveLength(0);
    legacy.school.currentMonth = month + 1;
    expect(importGame(exportGame(legacy))!.tournaments.qualification).toBeUndefined();
  });

  it.each([[24, 6], [100, 12]])("keeps all regular places plus personal invites with %i members", (size, slots) => {
    let state = circuitSchool(size);
    for (const month of [12, 16, 18, 23]) state = playMonth(state, month);
    const previous = state.tournaments.results;
    for (const [month, target] of [[24, "academy"], [28, "national"], [30, "champions"]] as const) {
      state = playMonth(state, month);
      const last = previous.find((r) => r.level === target)!;
      const podiumIds = new Set([...last.arenaPodium, ...last.stylePodium].map((p) => p.participantId));
      const expected = last.participants.flatMap((p) => podiumIds.has(p.id) && p.ownedContactId ? [p.ownedContactId] : []);
      expect(expected.length).toBeGreaterThan(0);
      const result = state.tournaments.results.at(-1)!;
      const q = state.tournaments.qualification!;
      expect(q.level).toBe(target);
      expect(new Set(q.podiumContactIds)).toEqual(new Set(expected));
      expect(result.qualifiers).toHaveLength(month === 24 ? slots : 6);
      expect(result.qualifiers.every((p) => !p.ownedContactId || !expected.includes(p.ownedContactId))).toBe(true);
      if (month === 24) expect(q.contactIds).toHaveLength(slots + expected.length);
      else expect(result.participants).toHaveLength(64);
      expect(new Set(q.contactIds).size).toBe(q.contactIds.length);
      expect(state.tournaments.immuneContactIds).toEqual(q.contactIds);
      state = importGame(exportGame(state))!;
      expect(state.tournaments.qualification).toEqual(q);
      if (target === "champions") {
        expect(result.seasonScores!.some((row) => row.placements?.academy)).toBe(true);
        expect(state.tournaments.results.at(-1)?.seasonScores).toEqual(result.seasonScores);
      }
    }
    const expected = state.tournaments.qualification!.contactIds;
    const last = playMonth(state, 35).tournaments.results.at(-1)!;
    expect(last.participants).toHaveLength(64);
    expect(new Set(last.participants.flatMap((p) => p.ownedContactId ?? []))).toEqual(new Set(expected));
  });

  it("honours the previous national podium even when the school skips lower levels", () => {
    let state = circuitSchool(12);
    for (const month of [12, 16, 18, 23]) state = playMonth(state, month);
    const last = state.tournaments.results.find((r) => r.level === "national")!;
    const champion = last.participants.find((p) => p.id === last.arenaRanking[0])!.ownedContactId!;
    const other = last.participants.find((p) => p.ownedContactId && p.ownedContactId !== champion)!.ownedContactId!;
    // Keep one double medallist and remove another before the invitation is assigned.
    state.tournaments.results = [{
      ...last,
      arenaPodium: [last.arenaPodium[0], { ...last.arenaPodium[1], participantId: last.participants.find((p) => p.ownedContactId === other)!.id }],
      stylePodium: [{ ...last.stylePodium[0], participantId: last.arenaRanking[0] }],
    }];
    state.contacts = state.contacts.filter((c) => c.id === champion);
    state = playMonth(state, 24);
    expect(state.tournaments.qualification).toMatchObject({ level: "national", season: 2, contactIds: [champion] });
    const withdrawn = playMonth({
      ...state, contacts: [], tournaments: { ...state.tournaments, immuneContactIds: [] },
    }, 28);
    expect(withdrawn.tournaments.qualification?.contactIds).toEqual([champion]);
    expect(withdrawn.tournaments.immuneContactIds).toEqual([]);
    expect(playMonth(withdrawn, 30).tournaments.results.at(-1)?.vacantQualificationContactIds).toEqual([champion]);
    state = playMonth(state, 28);
    expect(state.tournaments.immuneContactIds).toEqual([champion]);
    state = playMonth(state, 30);
    const field = state.tournaments.results.at(-1)!;
    expect(field.season).toBe(2);
    expect(field.level).toBe("national");
    expect(field.participants.flatMap((p) => p.ownedContactId ?? [])).toEqual([champion]);
  });

  it("records the credited prize with Business Strategy and counts the actual finalists", () => {
    let state = circuitSchool(12);
    state.network.reputationUpgrades = { socialGadgets: 1 };
    state = playMonth(state, 12);
    for (const [month, prize] of [[16, 1_250], [18, 6_250], [23, 25_000]]) {
      const before = state.school.euros;
      const delegation = state.tournaments.qualification!.contactIds;
      state = playMonth(state, month);
      const result = state.tournaments.results.at(-1)!;
      expect(result.participants.flatMap((p) => p.ownedContactId ?? []).sort()).toEqual([...delegation].sort());
      expect(result.rewards.reduce((sum, reward) => sum + reward.euros, 0)).toBe(prize);
      expect(state.school.euros - before).toBe(prize);
      const notice = state.messages.find((entry) => entry.threadKey === "tournaments")!;
      expect(notice.preview).toContain(`${delegation.length} dei nostri in gara`);
      expect(notice.preview.replace(/\D/g, "")).toContain(String(prize));
    }
  });

  it("captures slots at each source tournament without rewriting prior qualification", () => {
    const schoolResult = processTournamentAtMonthEnd(createSchool(100), 12, 10_000);

    expect(schoolResult.tournaments.results.at(-1)?.qualificationAllocation).toEqual({
      destinationLevel: "academy",
      activeMembers: 100,
      slotCount: 12,
    });
    expect(schoolResult.tournaments.qualification).toMatchObject({
      level: "academy",
      season: 1,
      slotCount: 12,
      activeMembersAtQualification: 100,
    });
    expect(schoolResult.tournaments.qualification?.contactIds).toHaveLength(12);

    const reducedSchool = {
      ...schoolResult,
      school: { ...schoolResult.school, activeMembers: 90 },
    };
    const academyResult = processTournamentAtMonthEnd(reducedSchool, 16, 20_000);
    const academyTournament = academyResult.tournaments.results.at(-1)!;

    expect(academyTournament.level).toBe("academy");
    expect(academyTournament.participants.filter((entry) => entry.ownedContactId)).toHaveLength(12);
    expect(academyTournament.qualificationAllocation).toEqual({
      destinationLevel: "national",
      activeMembers: 90,
      slotCount: 6,
    });
  });

  it("runs the next tournament with a bye when every school qualifier has left", () => {
    const initial = createSchool(6);
    const qualified = initial.contacts.find((contact) => contact.status === "enrolled")!;
    const state = {
      ...initial,
      contacts: initial.contacts.map((contact) =>
        contact.id === qualified.id
          ? { ...contact, status: "departed" as const }
          : contact,
      ),
      school: { ...initial.school, activeMembers: 5 },
      tournaments: {
        ...initial.tournaments,
        qualification: {
          level: "academy" as const,
          season: 1,
          contactIds: [qualified.id],
          slotCount: 6 as const,
          activeMembersAtQualification: 6,
        },
        immuneContactIds: [],
      },
    };

    const processed = processTournamentAtMonthEnd(state, 16, 20_000);
    const result = processed.tournaments.results.at(-1)!;

    expect(result.level).toBe("academy");
    expect(result.participants).toHaveLength(63);
    expect(result.vacantQualificationContactIds).toEqual([qualified.id]);
    expect(processed.tournaments.missedTournaments).toEqual([]);
  });
});

describe("secret legendary tournament trials", () => {
  function invitePalena() {
    const state = createInitialState(1_000, "Manager");
    const contact = createSecretLegendaryContact(state, "marco-palena", 2_000, "available");
    contact.forms = [];
    contact.source = "event";
    const writing = startNextCampaign({ ...state, emails: [], contacts: [contact, ...state.contacts] }, 3_000);
    writing.emails[0].status = "sending";
    return { contact, writing, sent: finalizeEmail(writing, writing.emails[0].id, 4_000) };
  }

  it.each(["trialBooked", "lost"] as const)("supersedes a pending %s with just the tournament trial", (result) => {
    const { contact, sent } = invitePalena();
    const reply = { ...sent.pendingEmailOutcomes[0], result };
    const scheduled = scheduleSecretLegendaryTrial({ ...sent, pendingEmailOutcomes: [reply] }, "marco-palena", 5_000);
    expect(scheduled.pendingEmailOutcomes).toEqual([]);
    expect(resolveEmailOutcome(scheduled, reply, reply.resolvesAt)).toBe(scheduled);
    expect(scheduled.scheduledTrials).toMatchObject([{ contactId: contact.id, secretLegendaryId: "marco-palena" }]);
    expect(scheduled.contacts.find((entry) => entry.id === contact.id)?.forms).toEqual(getSecretLegendaryForms("marco-palena"));
    expect(isValidGameState(scheduled)).toBe(true);
    const restored = importGame(exportGame(scheduled))!;
    expect(restored.scheduledTrials).toHaveLength(1);
    const trial = restored.scheduledTrials[0];
    const enrolled = resolveTrial({ ...restored, legendaryPity: 100 }, trial, trial.resolvesAt, 1);
    expect(enrolled.collaborators.find((person) => person.contactId === contact.id)?.forms)
      .toEqual(getSecretLegendaryForms("marco-palena"));
  });

  it("retires an outgoing invitation or upgrades an ordinary booking, preserving better progress", () => {
    const { contact, writing, sent } = invitePalena();
    const scheduled = scheduleSecretLegendaryTrial(writing, "marco-palena", 5_000);
    expect(finalizeEmail(scheduled, writing.emails[0].id, 6_000)).toBe(scheduled);
    const ordinary = resolveEmailOutcome(sent, sent.pendingEmailOutcomes[0], 6_000);
    ordinary.contacts.find((entry) => entry.id === contact.id)!.forms = ["form-5-long"];
    const replaced = scheduleSecretLegendaryTrial(ordinary, "marco-palena", 7_000);
    expect(replaced.scheduledTrials).toMatchObject([{ contactId: contact.id, secretLegendaryId: "marco-palena" }]);
    expect(replaced.statistics.trialsBooked).toBe(ordinary.statistics.trialsBooked);
    expect(replaced.contacts.find((entry) => entry.id === contact.id)?.forms)
      .toEqual([...getSecretLegendaryForms("marco-palena"), "form-5-long"]);
    const legacy = structuredClone(replaced);
    legacy.scheduledTrials.unshift({ ...ordinary.scheduledTrials[0], equipmentUsed: 1 });
    legacy.equipment.availableSwords--;
    const restored = importGame(exportGame(legacy))!;
    expect(restored.scheduledTrials).toMatchObject([{ secretLegendaryId: "marco-palena" }]);
    expect(restored.equipment.availableSwords).toEqual(replaced.equipment.availableSwords);
  });

  it("keeps Daniele Maggi external and donates 3.000 euros after every defeat", () => {
    const initial = createInitialState(1_000, "Manager");

    expect(scheduleSecretLegendaryTrial(initial, "daniele-maggi", 10_000)).toBe(initial);

    const first = resolveSecretLegendaryDefeat(initial, "daniele-maggi", 20_000);
    const second = resolveSecretLegendaryDefeat(first, "daniele-maggi", 30_000);

    expect(first.contacts).toHaveLength(initial.contacts.length);
    expect(first.scheduledTrials).toEqual([]);
    expect(second.school.euros).toBe(initial.school.euros + 6_000);
    expect(second.statistics.eurosEarned).toBe(initial.statistics.eurosEarned + 6_000);
    expect(second.network.secretLegendaries["daniele-maggi"]).toMatchObject({
      status: "external",
      defeats: 2,
      failedTrials: 0,
    });
    expect(second.messages).toHaveLength(initial.messages.length);
    expect(second.narrative.history.at(-1)).toMatchObject({
      definitionId: "thirty-milanese-coins",
      title: "Trenta denari milanesi",
      effects: { euros: 3_000 },
    });
    expect(getDiscoveredLegendaryIds(initial).has("daniele-maggi")).toBe(false);
    expect(getDiscoveredLegendaryIds(first).has("daniele-maggi")).toBe(true);
  });

  it("starts Marco Palena's automatic 30-second trial without an email", () => {
    const initial = createInitialState(1_000, "Manager");
    const scheduled = scheduleSecretLegendaryTrial(initial, "marco-palena", 20_000);
    const contact = scheduled.contacts.at(-1)!;
    const trial = scheduled.scheduledTrials.at(-1)!;

    expect(contact).toMatchObject({
      firstName: "Marco",
      lastName: "Palena",
      email: "marco.palena@ludosport.net",
      source: "tournament",
      status: "trialScheduled",
      secretLegendaryId: "marco-palena",
      tournamentExperience: 0,
      arenaBase: 85,
      styleBase: 95,
    });
    expect(contact.forms).toContain("form-4-long");
    expect(trial.resolvesAt - trial.startsAt).toBe(GAME_CONFIG.secretLegendaryTrialDurationMs);
    expect(scheduled.emails).toHaveLength(initial.emails.length);
    expect(scheduled.network.secretLegendaries["marco-palena"]).toMatchObject({
      status: "trial",
      defeats: 1,
    });
  });

  it("enrolls on success and returns the athlete to the external pool on failure", () => {
    const initial = createInitialState(1_000, "Manager");
    const scheduled = scheduleSecretLegendaryTrial(initial, "lorenzo-todaro", 20_000);
    const baseTrial = scheduled.scheduledTrials.at(-1)!;
    const chance = getLegendaryEnrollmentChance(scheduled, "lorenzo-todaro");
    const successSeed = findSeed((roll) => roll < chance);
    const failureSeed = findSeed((roll) => roll > chance);

    const successTrial = { ...baseTrial, resultSeed: successSeed };
    const successState = {
      ...scheduled,
      scheduledTrials: [successTrial],
    };
    const enrolled = resolveTrial(successState, successTrial, successTrial.resolvesAt, 1);
    expect(enrolled.network.secretLegendaries["lorenzo-todaro"]).toMatchObject({
      status: "enrolled",
      enrolledContactId: successTrial.contactId,
    });
    expect(enrolled.contacts.find((contact) => contact.id === successTrial.contactId)?.status)
      .toBe("enrolled");

    const failureTrial = { ...baseTrial, resultSeed: failureSeed };
    const failureState = {
      ...scheduled,
      scheduledTrials: [failureTrial],
    };
    const rejected = resolveTrial(failureState, failureTrial, failureTrial.resolvesAt, 1);
    expect(rejected.network.secretLegendaries["lorenzo-todaro"]).toMatchObject({
      status: "external",
      failedTrials: 1,
    });
    expect(rejected.contacts.find((contact) => contact.id === failureTrial.contactId)?.status)
      .toBe("lost");

    const retried = scheduleSecretLegendaryTrial(rejected, "lorenzo-todaro", 40_000);
    expect(retried.contacts.filter((contact) =>
      contact.secretLegendaryId === "lorenzo-todaro",
    )).toHaveLength(1);
    expect(retried.scheduledTrials).toHaveLength(2);
    expect(retried.scheduledTrials.at(-1)?.contactId).toBe(failureTrial.contactId);
    expect(retried.contacts.find((contact) => contact.id === failureTrial.contactId)?.status)
      .toBe("trialScheduled");
  });
});

describe("tournament reward effects", () => {
  it("uses the requested tournament reward catalogue", () => {
    expect(getTournamentReward("academy", "arena", 1)).toMatchObject({
      euros: 500,
      followers: 5,
      contacts: 0,
    });
    expect(getTournamentReward("academy", "style", 2)).toMatchObject({
      euros: 250,
      followers: 2,
      contacts: 0,
    });
    expect(getTournamentReward("academy", "arena", 3)).toMatchObject({
      euros: 250,
      followers: 1,
      contacts: 0,
    });
    expect(getTournamentReward("national", "arena", 1)).toMatchObject({
      euros: 2_500,
      followers: 10,
      contacts: 0,
    });
    expect(getTournamentReward("national", "style", 2)).toMatchObject({
      euros: 1_250,
      followers: 5,
      contacts: 0,
    });
    expect(getTournamentReward("national", "arena", 3)).toMatchObject({
      euros: 700,
      followers: 3,
      contacts: 0,
    });
    expect(getTournamentReward("champions", "arena", 1)).toMatchObject({
      euros: 10_000,
      followers: 15,
      contacts: 0,
    });
    expect(getTournamentReward("champions", "style", 2)).toMatchObject({
      euros: 5_000,
      followers: 10,
      contacts: 0,
    });
    expect(getTournamentReward("champions", "arena", 3)).toMatchObject({
      euros: 2_500,
      followers: 5,
      contacts: 0,
    });
  });

  function rewardState() {
    const initial = createInitialState(1_000, "Manager");
    return {
      ...initial,
      contacts: initial.contacts.map((contact) => ({ ...contact, status: "enrolled" as const })),
      emails: [],
      school: {
        ...initial.school,
        activeMembers: initial.contacts.length,
        fame: initial.contacts.length,
      },
    };
  }

  function resultWithReward(reward: TournamentResult["rewards"][number]): TournamentResult {
    return resultWithRewards([reward]);
  }

  function resultWithRewards(rewards: TournamentResult["rewards"]): TournamentResult {
    return {
      id: "reward-result",
      level: "academy",
      season: 1,
      completedAt: 2_000,
      participants: [],
      matches: [],
      groupStandings: [],
      arenaRanking: [],
      styleRanking: [],
      arenaPodium: [],
      stylePodium: [],
      qualifiers: [],
      rewards,
      secretLegendaryDefeatedIds: [],
    };
  }

  it("adds tournament followers from both disciplines to the audience, Fame and career", () => {
    const state = rewardState();
    const rewarded = applyTournamentRewards(state, resultWithRewards([
      getTournamentReward("academy", "arena", 1),
      getTournamentReward("academy", "style", 2),
    ]), 2_000);

    expect(rewarded.school.euros).toBe(state.school.euros + 750);
    expect(rewarded.school.followers).toBe(state.school.followers + 7);
    expect(rewarded.school.fame).toBe(state.school.fame + 7);
    expect(rewarded.statistics.socialFollowersGained)
      .toBe(state.statistics.socialFollowersGained + 7);
  });

  it("can reach the first Virale medal with a tournament prize before opening Social", () => {
    const state = rewardState();
    const rewarded = applyTournamentRewards({
      ...state,
      school: { ...state.school, followers: 900, fame: 900 },
      statistics: { ...state.statistics, socialFollowersGained: 900 },
    }, resultWithReward({
      discipline: "arena", position: 1, euros: 0, followers: 100, contacts: 0,
    }), 2_000);
    expect(rewarded.unlocks.social).toBe(false);
    expect(rewarded.statistics.socialFollowersGained).toBe(1_000);
    expect(getNewAchievementKeys(rewarded)).toContain("followers:bronze");
  });

  it("puts random tournament contacts into the email queue", () => {
    const state = rewardState();
    const rewarded = applyTournamentRewards(state, resultWithReward({
      discipline: "arena",
      position: 1,
      euros: 1_000,
      contacts: 3,
      bonus: { kind: "random-contacts", amount: 3 },
    }), 2_000);

    const tournamentContacts = rewarded.contacts.filter((contact) => contact.source === "tournament");
    expect(tournamentContacts).toHaveLength(3);
    expect(rewarded.emails.some((email) => email.contactId === tournamentContacts[0].id)).toBe(true);
    expect(tournamentContacts.filter((contact) => contact.status === "available")).toHaveLength(2);
  });

  it("creates guaranteed special contacts for email, trial and enrollment rewards", () => {
    const emailState = applyTournamentRewards(rewardState(), resultWithReward({
      discipline: "style",
      position: 2,
      euros: 2_500,
      contacts: 0,
      bonus: { kind: "email", rarity: "ultra-rare" },
    }), 2_000);
    const emailContact = emailState.contacts.at(-1)!;
    expect(emailContact.rarity).toBe("ultra-rare");
    expect(emailState.emails.at(-1)?.contactId).toBe(emailContact.id);

    const trialState = applyTournamentRewards(rewardState(), resultWithReward({
      discipline: "arena",
      position: 1,
      euros: 5_000,
      contacts: 0,
      bonus: { kind: "trial", rarity: "ultra-rare" },
    }), 2_000);
    expect(trialState.contacts.at(-1)?.rarity).toBe("ultra-rare");
    expect(trialState.contacts.at(-1)?.status).toBe("trialScheduled");
    expect(trialState.scheduledTrials).toHaveLength(1);

    const enrollmentState = applyTournamentRewards(rewardState(), resultWithReward({
      discipline: "arena",
      position: 1,
      euros: 50_000,
      contacts: 0,
      bonus: { kind: "enrollment", rarity: "legendary" },
    }), 2_000);
    expect(enrollmentState.contacts.at(-1)?.rarity).toBe("legendary");
    expect(enrollmentState.contacts.at(-1)?.status).toBe("enrolled");
    expect(enrollmentState.collaborators).toHaveLength(1);
    expect(enrollmentState.school.activeMembers).toBe(rewardState().school.activeMembers + 1);
  });

  it("falls back to Ultra Rare when no standard Legendary profile is available", () => {
    const state = rewardState();
    const exhausted = {
      ...state,
      legendaryCollaborators: {
        ...state.legendaryCollaborators,
        enrolledProfileIds: [
          "andrea-simonazzi",
          "eva-parodi",
          "andrea-ferrari",
          "marco-gabriele-fedozzi",
          "matteo-scarzello",
          "chris-usai",
          "guglielmo-oliveri",
          "niccolo-efrati",
        ] as SpecialCollaboratorId[],
      },
    };
    const result = resultWithReward({
      discipline: "arena",
      position: 1,
      euros: 50_000,
      contacts: 0,
      bonus: { kind: "enrollment", rarity: "legendary" },
    });

    const resolved = resolveTournamentRewardFallbacks(exhausted, result, 2_000);
    const rewarded = applyTournamentRewards(exhausted, result, 2_000);

    expect(resolved.rewards[0].bonus).toEqual({
      kind: "enrollment",
      rarity: "ultra-rare",
    });
    expect(rewarded.contacts.at(-1)).toMatchObject({
      rarity: "ultra-rare",
      specialProfileId: undefined,
      status: "enrolled",
    });
    expect(rewarded.collaborators).toHaveLength(exhausted.collaborators.length);
  });

  it("restores failed Legendary profiles to the tournament reward pool after notification expiry", () => {
    const state = rewardState();
    const failedProfileId = "eva-parodi" as const;
    const failedContact = {
      ...state.contacts[0],
      id: "contact-failed-eva",
      firstName: "Eva",
      lastName: "Parodi",
      status: "lost" as const,
      rarity: "legendary" as const,
      specialProfileId: failedProfileId,
    };
    const trialResolvedAt = 2_000;
    const waitingForExpiry = {
      ...state,
      contacts: [...state.contacts, failedContact],
      scheduledTrials: [{
        id: "trial-failed-eva",
        contactId: failedContact.id,
        startsAt: 1_000,
        resolvesAt: trialResolvedAt,
        resultSeed: 1,
        status: "completed" as const,
      }],
      legendaryCollaborators: {
        ...state.legendaryCollaborators,
        enrolledProfileIds: SPECIAL_COLLABORATORS
          .filter((profile) => profile.id !== failedProfileId)
          .map((profile) => profile.id),
      },
    };
    const result = resultWithReward({
      discipline: "arena",
      position: 1,
      euros: 50_000,
      contacts: 0,
      bonus: { kind: "trial", rarity: "legendary" },
    });
    const expiresAt = trialResolvedAt + GAME_CONFIG.dayTrialLostVisibilityMs;

    expect(resolveTournamentRewardFallbacks(
      waitingForExpiry,
      result,
      expiresAt - 1,
    ).rewards[0].bonus).toMatchObject({ rarity: "ultra-rare" });
    expect(resolveTournamentRewardFallbacks(
      waitingForExpiry,
      result,
      expiresAt,
    ).rewards[0].bonus).toMatchObject({ rarity: "legendary" });
  });
});

describe("no school title before the Accademico tappa (10/10/2026)", () => {
  const FORMS = ["form-1", "form-2", "course-y", "form-3-long", "form-4-long", "form-5-long"] as const;

  function strongAcademy(tappaOpen: boolean) {
    const initial = addAdminMembers(createInitialState(1_000, "Manager"), 12);
    const enrolled = initial.contacts.filter((contact) => contact.status === "enrolled");
    return {
      ...initial,
      unlocks: { ...initial.unlocks, forms: true, tournaments: true },
      contacts: initial.contacts.map((contact) => contact.status === "enrolled"
        ? { ...contact, forms: [...FORMS], arenaBase: 100, styleBase: 100, tournamentExperience: 20 }
        : contact),
      tutorial: {
        ...initial.tutorial,
        completedSceneIds: tappaOpen ? [...initial.tutorial.completedSceneIds, "academy-goal"] : initial.tutorial.completedSceneIds,
      },
      tournaments: {
        ...initial.tournaments,
        qualification: {
          level: "academy" as const,
          season: 1,
          contactIds: enrolled.map((contact) => contact.id),
          slotCount: 12 as const,
          activeMembersAtQualification: 12,
        },
        immuneContactIds: [],
      },
    };
  }

  const schoolTitles = (result: TournamentResult) => {
    const owned = new Set(result.participants.filter((entry) => entry.ownedContactId).map((entry) => entry.id));
    return [result.arenaRanking[0], result.styleRanking[0]].filter((id) => owned.has(id)).length;
  };

  it("quietly redraws until both titles and the Nazionale places go elsewhere, and stops once the tappa is open", () => {
    let titlesAfter = 0;
    for (let seed = 1; seed <= 10; seed += 1) {
      const before = processTournamentAtMonthEnd({ ...strongAcademy(false), randomSeed: seed }, 16, 20_000);
      const result = before.tournaments.results.at(-1)!;
      expect(result.level).toBe("academy");
      expect(schoolTitles(result)).toBe(0);
      expect(before.tournaments.academyTitlesCurrentSchool ?? 0).toBe(0);
      // Nobody of ours goes to the Nazionale either.
      expect(result.qualifiers.some((qualifier) => qualifier.ownedContactId)).toBe(false);
      expect(before.tournaments.qualification).toBeUndefined();
      const after = processTournamentAtMonthEnd({ ...strongAcademy(true), randomSeed: seed }, 16, 20_000);
      titlesAfter += schoolTitles(after.tournaments.results.at(-1)!);
    }
    expect(titlesAfter).toBeGreaterThan(0);
  });
});
