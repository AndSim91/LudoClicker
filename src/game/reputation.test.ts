import { GAME_CONFIG } from "./config";
import { expect, it } from "vitest";
import { SPECIAL_COLLABORATORS } from "../content/specialCollaborators";
import { getDiscoveredLegendaryIds } from "../features/ludowiki/ludodexPresentation";
import { addAdminMembers } from "./adminFlow";
import { createAcquiredContacts } from "./contacts";
import { createInitialState } from "./engine";
import { getMonthlyMemberFees, getMonthlyOperationalIncome } from "./membershipEconomy";
import {
  addSchoolToMap,
  getMonthlyNetworkRent,
  getPrestigeReputationPreview,
  getAthleteBaseBonus,
  getFormBonusMultiplier,
  getRenewalProtection,
  getReputationMultiplier,
} from "./reputation";
import { getYearlyRiskReduction } from "./athleteImmunity";
import { collectFees } from "./membershipFlow";
import { getGroupedMemberCount } from "./memberGroups";
import { getAthleteTournamentStats, rollAthleteBaseStats } from "./athleteStats";
import { getEventContactMultiplier } from "./eventRewards";
import { getEmailBookingChance, getEnrollmentChance, getMemberAnnualDepartureChance, getWritingPower } from "./formulas";
import { completeShortGoal, foundSchool } from "./schoolProgressionFlow";
import { getTrainingDurationMultiplier } from "./teacherTrainingFlow";
import { getMonthlySocialIncome } from "./social";
import { migrate } from "./saveMigrations";
import type { GameState } from "./types";

/** A school left behind as saved up to v90. */
const legacySchool = (monthlyRent?: number, name = "Ordine delle Onde") => ({
  id: `school-${monthlyRent}`,
  name,
  city: "Genova",
  motto: "",
  specialization: "generale",
  membersAtTransfer: 100,
  emailsSent: 0,
  eventsCompleted: 0,
  transferredAt: 0,
  ...(monthlyRent === undefined ? {} : { monthlyRent }),
});

const details = { name: "Ordine del Faro", city: "Trieste" };

/** A school of 125 members, 8.000 Fama, an Accademico and a national title: ready to found. */
function readySchool(base: GameState = createInitialState(1_000, "Tester")): GameState {
  const withMembers = addAdminMembers(base, 125 - base.school.activeMembers);
  return {
    ...withMembers,
    school: { ...withMembers.school, fame: 8_000 },
    tournaments: { ...withMembers.tournaments, academyTitlesCurrentSchool: 1, nationalTitlesCurrentSchool: 1 },
  };
}

it.each([
  // Fondazioni già completate, Fama, punti da Fama, prossima soglia.
  [0, 0, 0, 1_000],
  [0, 999, 0, 1_000],
  [0, 1_000, 1, 2_000],
  [1, 1_000, 1, 2_000],
  [2, 999, 0, 1_000],
  [2, 1_000, 1, 2_000],
  [2, 1_999, 1, 2_000],
  [2, 2_000, 2, 4_000],
  [0, 3_999, 2, 4_000],
  [0, 4_000, 3, 6_000],
  [0, 5_999, 3, 6_000],
  [0, 6_000, 4, 10_000],
  [9, 9_999, 4, 10_000],
  [9, 10_000, 5, 16_000],
  [9, 16_000, 6, 26_000],
  [9, 1_000_000, 14, 1_220_000],
  [9, 10_000_000, 19, 13_530_000],
])("calcola la Reputazione dopo %i fondazioni con %i di Fama", (schoolCount, fame, famePoints, nextFamePoint) => {
  const state = createInitialState(1_000);
  state.network.schoolCount = schoolCount;
  state.school.fame = fame;
  state.tournaments.academyTitlesCurrentSchool = 1;
  expect(getPrestigeReputationPreview(state)).toMatchObject({ famePoints, nextFamePoint, points: 1 + famePoints });
});

it.each([
  [999, 0],
  [1_000, 1],
  [6_000, 4],
])("alla fondazione accredita i punti per %i di Fama e conserva i punti non spesi", (fame, famePoints) => {
  const ready = readySchool();
  ready.school.fame = fame;
  ready.network.reputation = 2;
  const founded = foundSchool(ready, details, 2_000);
  expect(founded.statistics.career?.reputationEarned).toBe(3 + famePoints);
  expect(founded.network.reputation).toBe(2 + 3 + famePoints);
});

it.each([false, true])("somma i cinque premi una sola volta anche con meno di 1.000 di Fama (Superba %s)", (superba) => {
  const ready = readySchool();
  ready.school.fame = 999;
  ready.tournaments.academyTitlesCurrentSchool = 2;
  ready.tournaments.nationalTitlesCurrentSchool = 2;
  expect(getPrestigeReputationPreview(ready)).toMatchObject({ famePoints: 0, nationalWin: true, points: 3, rentPerPoint: 50 });
  ready.tournaments.championsVictoryCurrentSchool = true;
  expect(getPrestigeReputationPreview(ready).points).toBe(6);
  const win = { schoolYear: 2, teamId: "home", schoolName: ready.school.name, athleteNames: ["A", "B"] as [string, string], superba };
  ready.tournaments.reptile.hall = [win, win];
  expect(getPrestigeReputationPreview(ready)).toMatchObject({ points: 8, reptileWin: superba ? "superba" : "reptile" });
  ready.tournaments.chroniclesVictoryCurrentSchool = true;
  expect(getPrestigeReputationPreview(ready).points).toBe(10);
  expect(foundSchool(ready, details, 2_000).network.reputation).toBe(10);
});

it.each([false, true])("does not award prestige for a visiting namesake (Superba %s)", (superba) => {
  const state = readySchool();
  const points = getPrestigeReputationPreview(state).points;
  state.tournaments.reptile.hall = [{
    teamId: "reptile-external-1", schoolName: state.school.name, schoolYear: 2,
    athleteNames: ["A", "B"], home: false, superba,
  }];
  expect(getPrestigeReputationPreview(state).points).toBe(points);
  delete state.tournaments.reptile.hall[0].home;
  expect(getPrestigeReputationPreview(state).points).toBe(points);
});

it("spends points for good: permanent upgrades stay, rent points only lock this school's rent", () => {
  const first = foundSchool(readySchool(), details, 2_000, { upgrades: { writing: 2 }, rent: 4 });
  // 7 points earned (1 + 2 + 4 from 8.000 Fama), 6 spent.
  expect(first.network.reputation).toBe(1);
  expect(first.statistics.career?.reputationEarned).toBe(7);
  expect(first.messages.some(message => message.preview.includes("Reputazione +7, 1 punto ancora da spendere"))).toBe(true);
  expect(first.network.reputationUpgrades?.writing).toBe(2);
  expect(getReputationMultiplier(first, "writing")).toBeCloseTo(1.4);
  // Scrittura (14/10): +1 character per input per point, not +20%.
  expect(first.player.writingPower).toBe(3);
  // 125 members × 40 € × 10% = 500 € of rent value; 4 points = 40% = 200 €.
  expect(first.network.monthlyRent).toBe(200);
  // The map keeps name, city and the Fama the school had.
  expect(first.network.schools).toEqual([{ name: "Ordine delle Onde", city: "Genova", fame: 8_000 }]);
  expect(first.network.schoolCount).toBe(1);
  expect(first.school.fame).toBe(0);
  // 14/10/2026: the first pagella of the new school starts from today's counters.
  expect(first.annual?.ledger?.start.membersEnrolled).toBe(first.statistics.membersEnrolled);
  expect(first.annual?.ledger?.start.eurosEarned).toBe(first.statistics.eurosEarned);

  // The next school starts again from 0% rent: 5 more points add 50% of its own value.
  const second = foundSchool(readySchool(first), details, 3_000, { upgrades: {}, rent: 5 });
  expect(second.network.reputation).toBe(3);
  expect(second.statistics.career?.reputationEarned).toBe(14);
  expect(second.network.monthlyRent).toBe(450);
  expect(second.network.schools.map((entry) => entry.name)).toEqual(["Ordine delle Onde", "Ordine del Faro"]);
  expect(second.network.reputationUpgrades?.writing).toBe(2);

  // No rent points: no new rent, the old ones stay.
  const third = foundSchool(readySchool(second), details, 4_000);
  expect(getMonthlyNetworkRent(third)).toBe(450);
  expect(third.network.reputation).toBe(10);
  expect(third.statistics.career?.reputationEarned).toBe(21);
});

it("refuses the foundation when the spending is not covered or exceeds a cap", () => {
  const ready = readySchool();
  expect(foundSchool(ready, details, 2_000, { upgrades: {}, rent: 8 })).toBe(ready);
  expect(foundSchool(ready, details, 2_000, { upgrades: { training: -1 }, rent: 0 })).toBe(ready);
  const nearlyMaxed = {
    ...ready,
    network: { ...ready.network, reputation: 10, reputationUpgrades: { enrollment: 48 } },
  };
  expect(foundSchool(nearlyMaxed, details, 2_000, { upgrades: { enrollment: 3 }, rent: 0 })).toBe(nearlyMaxed);
  // The rent has no cap: it is where the reputation goes once the upgrades are full.
  expect(foundSchool(nearlyMaxed, details, 2_000, { upgrades: {}, rent: 15 }).network.monthlyRent).toBe(750);
});

it("adds the fixed rents to the monthly income, raised only by Business Strategy", () => {
  const initial = createInitialState(1_000, "Tester");
  const withNetwork = { ...initial, network: { ...initial.network, monthlyRent: 1_200 } };
  expect(getMonthlyNetworkRent(withNetwork)).toBe(1_200);
  expect(getMonthlyOperationalIncome(withNetwork) - getMonthlyOperationalIncome(initial)).toBe(1_200);
  // 15/10: +25% a punto su ogni entrata che non sia la quota degli iscritti.
  const business = { ...withNetwork, network: { ...withNetwork.network, reputationUpgrades: { socialGadgets: 4 } } };
  expect(getMonthlyOperationalIncome(business) - getMonthlyOperationalIncome(initial)).toBe(2_400);
});

it("moves the Quote mensili points to Social e Gadget (v94)", () => {
  const initial = createInitialState(1_000, "Tester");
  const saved = { ...initial, version: 93, network: { ...initial.network, reputationUpgrades: { membershipFees: 4, events: 2 } } };
  const migrated = migrate(saved) as GameState;
  expect(migrated.version).toBe(GAME_CONFIG.version);
  expect(migrated.network.reputationUpgrades).toEqual({ socialGadgets: 4, events: 2 });
});

it("turns the old reputation into points and stops the automatic rents (v86)", () => {
  const initial = createInitialState(1_000, "Tester");
  const saved = { ...initial, version: 85, network: { ...initial.network, reputation: 4, reputationUpgrades: undefined, schools: [legacySchool(1_000)] } };
  const migrated = migrate(saved) as GameState;
  expect(migrated.version).toBe(GAME_CONFIG.version);
  expect(migrated.network.reputation).toBe(4);
  expect(migrated.network.reputationUpgrades).toEqual({});
  expect(migrated.network.monthlyRent).toBe(0);
  expect(migrated.school.fame).toBe(initial.school.fame);
});

it("lightens the network for the map (v91): name and city, count, total rent, at most 50 schools", () => {
  const initial = createInitialState(1_000, "Tester");
  const schools = Array.from({ length: 60 }, (_, index) => legacySchool(10, `Scuola ${index + 1}`));
  const saved = {
    ...initial,
    version: 90,
    school: { ...initial.school, motto: "Ogni onda", specialization: "redazione" },
    network: { ...initial.network, reputation: 1, reputationUpgrades: { trialBooking: 3, athleticPreparation: 2, writing: 4 }, schools },
  };
  const migrated = migrate(saved) as GameState;
  expect(migrated.version).toBe(GAME_CONFIG.version);
  expect(migrated.school).not.toHaveProperty("motto");
  expect(migrated.school).not.toHaveProperty("specialization");
  // Lezioni di prova is gone: its points come back; Capacità di miglioramento becomes Genetica.
  expect(migrated.network.reputation).toBe(4);
  expect(migrated.network.reputationUpgrades).toEqual({ writing: 4, genetics: 2 });
  expect(migrated.network).toMatchObject({ schoolCount: 60, monthlyRent: 600 });
  expect(migrated.network.schools).toHaveLength(GAME_CONFIG.networkMapSchoolsLimit);
  expect(migrated.network.schools[0]).toEqual({ name: "Scuola 1", city: "Genova" });
  expect(migrated.network.schools.at(-1)).toEqual({ name: "Scuola 60", city: "Genova" });
});

it("keeps the Sede madre and the latest schools on the map", () => {
  let schools: GameState["network"]["schools"] = [];
  for (let index = 1; index <= 60; index += 1) schools = addSchoolToMap(schools, { name: `${index}`, city: "X", fame: index });
  expect(schools).toHaveLength(50);
  expect(schools.map((school) => school.name).slice(0, 3)).toEqual(["1", "12", "13"]);
  expect(schools.at(-1)?.name).toBe("60");
});

it("keeps all 50 enrollment levels useful and combines renewal bonuses on the remaining risk", () => {
  const initial = createInitialState(1_000, "Tester");
  expect(getRenewalProtection(initial).combined).toBe(0);
  for (let enrollment = 1; enrollment <= 50; enrollment++) {
    const state = { ...initial, network: { ...initial.network, reputationUpgrades: { enrollment } } };
    expect(getEnrollmentChance(state, "legendary")).toBeCloseTo(Math.min(0.35, 0.15 * (1 + 0.15 * enrollment)));
    expect(getRenewalProtection(state).combined).toBeCloseTo(enrollment * 0.005);
  }
  const boosted = {
    upgrades: { ...initial.upgrades, "group-chat": 5 },
    network: { ...initial.network, reputationUpgrades: { enrollment: 20 } },
  };
  expect(getRenewalProtection(boosted)).toEqual({ chat: 0.5, network: 0.1, combined: 0.55 });
  const max = getRenewalProtection({ ...boosted, network: { ...boosted.network, reputationUpgrades: { enrollment: 50 } } });
  expect(max.combined).toBe(0.625);
  const reduction = getYearlyRiskReduction({ courseRiskReduction: 0.5 }, max.combined);
  expect(getMemberAnnualDepartureChance(["form-1"], "common", reduction)).toBe(0.15);
});

it("applies the same Network protection to individual and grouped members at the end of June", () => {
  const initial = createInitialState(1_000, "Tester", false);
  const june: GameState = {
    ...initial,
    randomSeed: 5,
    school: { ...initial.school, currentMonth: 18, activeMembers: 10, nextFeeAt: 2_000 },
    contacts: [{ ...initial.contacts[0], status: "enrolled", rarity: "common", enrolledMonth: 9, forms: [] }],
    memberGroups: [{ rarity: "common", source: "event", forms: [], count: 9 }],
  };
  // The first two rolls (0.690 and 0.773) lie between the two risks, 67.5% and 90%.
  const before = collectFees(june, 2_000, 1);
  const after = collectFees({ ...june, network: { ...june.network, reputationUpgrades: { enrollment: 50 } } }, 2_000, 1);
  expect(before.contacts[0].status).toBe("departed");
  expect(after.contacts[0].status).toBe("enrolled");
  expect(getGroupedMemberCount(after)).toBeGreaterThan(getGroupedMemberCount(before));
});

it("raises each base value by its branch rate, probabilities up to their maximum", () => {
  const initial = createInitialState(1_000, "Tester");
  const boosted = (levels: GameState["network"]["reputationUpgrades"]): GameState => ({
    ...initial,
    network: { ...initial.network, reputationUpgrades: levels },
  });
  const levelled = boosted({ writing: 5, events: 5, enrollment: 2, training: 10, genetics: 2 });

  // Scrittura: +1 character per input a point, for the player and for Redazione and Social.
  expect(getWritingPower(levelled)).toBe(getWritingPower(initial) + 5);
  // Eventi: more contacts at every event.
  expect(getEventContactMultiplier(levelled)).toBeCloseTo(getEventContactMultiplier(initial) * 2);
  // Two levels increase the enrollment base by 30%, without affecting trial bookings.
  expect(getEnrollmentChance(levelled, "common")).toBeCloseTo(0.8125);
  expect(getEmailBookingChance(levelled, "common")).toBeCloseTo(getEmailBookingChance(initial, "common"));
  expect(getEnrollmentChance(boosted({ enrollment: 50 }), "common")).toBeCloseTo(1);

  // Formazione (+10% a point from 15/10): every course, staff included, twice as fast at 10 points.
  const course = { formId: "form-1" as const, startedAt: 0, completesAt: 0 };
  const instructorCourse = { ...course, trainingTrack: "instructor" as const };
  for (const training of [course, instructorCourse]) {
    expect(getTrainingDurationMultiplier(levelled, "x", training)).toBeCloseTo(
      getTrainingDurationMultiplier(initial, "x", training) / 2,
    );
  }

  // Genetica: new athletes are born with higher base values.
  const plain = rollAthleteBaseStats(7, "common");
  const gifted = rollAthleteBaseStats(7, "common", undefined, getReputationMultiplier(levelled, "genetics"));
  expect(gifted.arena).toBe(Math.round(plain.arena * 1.2));
  expect(gifted.style).toBe(Math.round(plain.style * 1.2));

  const withMembers = addAdminMembers(initial, 50);
  const withFollowers = {
    ...withMembers,
    unlocks: { ...withMembers.unlocks, social: true },
    school: { ...withMembers.school, followers: 1_000 },
  };
  const socialUp = { ...withFollowers, network: { ...withFollowers.network, reputationUpgrades: { socialGadgets: 3 } } };
  // Business Strategy: the Social income grows (+25% a punto), the member fees do not.
  expect(getMonthlySocialIncome(withFollowers)).toBeGreaterThan(0);
  expect(getMonthlySocialIncome(socialUp)).toBeCloseTo(getMonthlySocialIncome(withFollowers) * 1.75);
  expect(getMonthlyMemberFees(socialUp)).toBe(getMonthlyMemberFees(withFollowers));
  expect(getMonthlyOperationalIncome(socialUp) - getMonthlyOperationalIncome(withFollowers))
    .toBeCloseTo(getMonthlySocialIncome(withFollowers) * 0.75);
});

it("lets a secret legendary recruited before join the ordinary legendaries of the next schools", () => {
  const initial = createInitialState(1_000, "Tester");
  const retained = { forms: ["form-1" as const], instructorForms: [], technicianForms: [], formBranchPreferences: [], joinedAt: 0, arenaBase: 140, styleBase: 150 };
  const state: GameState = {
    ...initial,
    legendaryCollaborators: {
      ...initial.legendaryCollaborators,
      // Every ordinary legendary is busy: the only free one is the secret Marco Palena.
      enrolledProfileIds: SPECIAL_COLLABORATORS.map((profile) => profile.id),
      retainedProgress: { "marco-palena": retained },
    },
  };
  const [contact] = createAcquiredContacts(state, 1, "event", 2_000, { forcedRarity: "legendary" }).contacts;
  expect(contact).toMatchObject({
    firstName: "Marco",
    lastName: "Palena",
    rarity: "legendary",
    specialProfileId: "marco-palena",
    secretLegendaryId: "marco-palena",
    arenaBase: 140,
    styleBase: 150,
  });
  // The Ludodex remembers it after the prestige too.
  expect(getDiscoveredLegendaryIds({ network: state.network, legendaryCollaborators: { ...state.legendaryCollaborators, enrolledProfileIds: [] } }))
    .toContain("marco-palena");
});

it("keeps the tutorial scenes already finished in the next school", () => {
  const ready = readySchool();
  const seen = {
    ...ready,
    tutorial: { completedSceneIds: ["first-invitation"], skippedSceneIds: ["first-event"], triggeredSceneIds: ["x"] },
  };
  expect(foundSchool(seen, details, 2_000).tutorial).toEqual({
    completedSceneIds: ["first-invitation"],
    skippedSceneIds: ["first-event"],
    triggeredSceneIds: [],
  });
});

it("brings one random Leggendario of the old school as the only member of the new one", () => {
  const ready = readySchool();
  const legendary = ready.contacts.find((contact) => contact.specialProfileId) ??
    { ...ready.contacts[0], rarity: "legendary" as const, specialProfileId: SPECIAL_COLLABORATORS[0].id };
  const withLegendary: GameState = {
    ...ready,
    contacts: [
      ...ready.contacts.filter((contact) => contact.id !== legendary.id),
      { ...legendary, status: "enrolled", training: undefined },
    ],
  };
  const next = foundSchool(withLegendary, details, 2_000);
  const members = next.contacts.filter((contact) => contact.status === "enrolled");
  expect(members).toHaveLength(1);
  const followerId = members[0].specialProfileId;
  expect(members[0].forms).toEqual([]);
  expect(withLegendary.contacts.some((contact) =>
    contact.status === "enrolled" && contact.specialProfileId === followerId,
  )).toBe(true);
  expect(next.school.activeMembers).toBe(1);
  expect(next.legendaryCollaborators.enrolledProfileIds).toEqual([followerId]);
  expect(next.contacts.filter((contact) => contact.specialProfileId === followerId)).toHaveLength(1);
});

it("restarts the Missioni delle Onde from series 1 at every new school", () => {
  const ready = readySchool();
  const advanced = {
    ...ready,
    statistics: { ...ready.statistics, emailsSent: 40 },
    shortGoal: { ...ready.shortGoal, definitionId: "book-trials" as const, completedCount: 21, target: 6 },
  };
  const founded = foundSchool(advanced, details, 2_000);
  expect(founded.shortGoal).toMatchObject({
    definitionId: "send-emails",
    completedCount: 0,
    target: 3,
    baseline: founded.statistics.emailsSent,
  });
  // Events are already open in a new school: no "Si esce dalla palestra" message.
  const completed = completeShortGoal({
    ...founded,
    school: { ...founded.school, euros: 0 },
    statistics: { ...founded.statistics, emailsSent: founded.statistics.emailsSent + 3 },
  }, 3_000, 1);
  expect(completed.shortGoal.completedCount).toBe(1);
  expect(completed.messages.some((message) => message.subject === "Si esce dalla palestra")).toBe(false);
});

it("adds 0,2 per Reputation point earned before Genetica, and Formazione raises what courses add", () => {
  const initial = createInitialState(1_000);
  const state = {
    ...initial,
    statistics: { ...initial.statistics, career: { ...initial.statistics.career!, reputationEarned: 10 } },
    network: { ...initial.network, reputationUpgrades: { training: 1 } },
  };
  expect(getAthleteBaseBonus(state)).toBe(2);
  const plain = rollAthleteBaseStats(7, "common");
  const boosted = rollAthleteBaseStats(7, "common", undefined, 1.4, getAthleteBaseBonus(state));
  expect(boosted.arena).toBe(Math.round((plain.arena + 2) * 1.4));

  const athlete = { ...initial.contacts[0], arenaBase: 100, styleBase: 100, forms: ["form-1" as const] };
  expect(getAthleteTournamentStats(athlete, athlete.forms, false, undefined, getFormBonusMultiplier(state)).arena)
    .toBeCloseTo(111);
});
