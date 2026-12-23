import { withMonthlyIncome } from "./fundsHistory";
import { mapPersonTrainings } from "./trainingSlots";
import { recordCareer } from "./career";
import { MISSED_RENEWAL_EVENT } from "../content/narrativeEvents";
import {
  getAthleteImmunityStatus,
  getYearlyRiskReduction,
  isAthleteImmuneFromDeparture,
  type AthleteDepartureContext,
} from "./athleteImmunity";
import { getSchoolYear, isSchoolYearDepartureMonth } from "./calendar";
import { GAME_CONFIG } from "./config";
import { roundCurrency, scaleCurrencyGain } from "./economy";
import { getMemberAnnualDepartureChance } from "./formulas";
import { isAgonistCourseUnlocked } from "../content/upgrades";
import { getRenewalProtection } from "./reputation";
import { departGroupedMembers } from "./memberGroups";
import { makeGameId } from "./ids";
import {
  getMonthlyIncomeBySource,
  getMonthlyOperationalIncome,
  recordIncomeBySource,
} from "./membershipEconomy";
import { nextRandom } from "./random";
import { processSeptemberLightInflation } from "./lightInflation";
import { payDebtInstallment } from "./debt";
import { closeAnnualMonth } from "./annualReport";
import type { GameState, SpecialCollaboratorId } from "./types";
import { processTournamentAtMonthEnd } from "./tournamentFlow";
import { processReptileCalendarTransition } from "./reptileFlow";
import { resetGadgetMonthlyRevenueForMonth } from "./gadgetRevenue";
import { triggerTutorialScene } from "./tutorialProgress";
import { MEMBER_DEPARTURES_TUTORIAL_SCENE_ID } from "../content/tutorialScenes";

/** Tutorial grace (06/10/2026; 9 dal 08/10): up to 9 members nobody leaves at year end, from the 10th on they can. */
export const DEPARTURE_FREE_MEMBERS = 9;

export function departMembers(
  state: GameState,
  memberIds: Iterable<string>,
  adjustActiveMembers = true,
  departureContext: AthleteDepartureContext = "unexpected-event",
): GameState {
  const requestedIds = new Set(memberIds);
  const collaboratorsByContactId = new Map(
    state.collaborators.map((collaborator) => [collaborator.contactId, collaborator]),
  );
  const immunityContext = {
    currentMonth: state.school.currentMonth,
    tournamentQualification: state.tournaments.qualification,
    activeMembers: state.school.activeMembers,
  };
  const departed = state.contacts.filter(
    (contact) => {
      const collaborator = collaboratorsByContactId.get(contact.id);
      const immunity = getAthleteImmunityStatus(
        immunityContext,
        contact,
        collaborator ?? contact,
        Boolean(collaborator),
      );
      return contact.status === "enrolled" &&
        requestedIds.has(contact.id) &&
        !isAthleteImmuneFromDeparture(immunity, departureContext);
    },
  );
  if (departed.length === 0) return state;

  const departedIds = new Set(departed.map((contact) => contact.id));
  const retainedProgress = { ...state.legendaryCollaborators.retainedProgress };
  const departedProfileIds = new Set<SpecialCollaboratorId>();
  for (const member of departed) {
    if (!member.specialProfileId) continue;
    const collaborator = collaboratorsByContactId.get(member.id);
    departedProfileIds.add(member.specialProfileId);
    retainedProgress[member.specialProfileId] = {
      forms: [...(collaborator?.forms ?? member.forms)],
      instructorForms: [...(collaborator?.instructorForms ?? [])],
      technicianForms: [...(collaborator?.technicianForms ?? [])],
      eLearningInstructorForms: [...(collaborator?.eLearningInstructorForms ?? [])],
      formBranchPreferences: [
        ...(collaborator?.formBranchPreferences ?? member.formBranchPreferences ?? []),
      ],
      joinedAt: collaborator?.joinedAt ?? member.acquiredAt,
      mastery: collaborator?.mastery ? { ...collaborator.mastery } : undefined,
      arenaBase: member.arenaBase,
      styleBase: member.styleBase,
      tournamentExperience: member.tournamentExperience,
      agonistCourseCompletions: member.agonistCourseCompletions,
      agonistCourseArenaBonus: member.agonistCourseArenaBonus,
      agonistCourseStyleBonus: member.agonistCourseStyleBonus,
      lastAgonistCourseYear: member.lastAgonistCourseYear,
      lastFormTrainingYear:
        collaborator?.lastFormTrainingYear ?? member.lastFormTrainingYear,
      formTrainingYearCount:
        collaborator?.formTrainingYearCount ?? member.formTrainingYearCount,
    };
  }

  return {
    ...state,
    contacts: state.contacts.map((contact) =>
      departedIds.has(contact.id)
        ? {
            ...contact,
            status: "departed",
            forms: [...(collaboratorsByContactId.get(contact.id)?.forms ?? contact.forms)],
            formBranchPreferences: [
              ...(collaboratorsByContactId.get(contact.id)?.formBranchPreferences ??
                contact.formBranchPreferences ?? []),
            ],
            lastFormTrainingYear:
              collaboratorsByContactId.get(contact.id)?.lastFormTrainingYear ??
              contact.lastFormTrainingYear,
            formTrainingYearCount:
              collaboratorsByContactId.get(contact.id)?.formTrainingYearCount ??
              contact.formTrainingYearCount,
            training: undefined,
          }
        : contact,
    ),
    collaborators: state.collaborators.filter(
      (collaborator) => !departedIds.has(collaborator.contactId),
    ),
    legendaryCollaborators: {
      ...state.legendaryCollaborators,
      enrolledProfileIds: state.legendaryCollaborators.enrolledProfileIds.filter(
        (profileId) => !departedProfileIds.has(profileId),
      ),
      retainedProgress,
    },
    school: adjustActiveMembers
      ? {
          ...state.school,
          activeMembers: Math.max(0, state.school.activeMembers - departed.length),
        }
      : state.school,
    statistics: {
      ...state.statistics,
      membersDeparted: state.statistics.membersDeparted + departed.length,
    },
  };
}

export function cancelMemberEnrollment(
  state: GameState,
  contactId: string,
): GameState {
  const member = state.contacts.find(
    (contact) =>
      contact.id === contactId &&
      contact.status === "enrolled" &&
      contact.favorite !== true,
  );
  if (!member) return state;

  const removedCollaboratorId = state.collaborators.find(
    (collaborator) => collaborator.contactId === contactId,
  )?.id;
  const departed = departMembers(
    state,
    [contactId],
    true,
    "manual-cancellation",
  );
  if (departed === state) return state;

  const secretLegendaryId = member.secretLegendaryId;
  return {
    ...departed,
    contacts: departed.contacts.map((contact) =>
      removedCollaboratorId && (
        contact.training?.instructorId === removedCollaboratorId ||
        contact.training?.technicianId === removedCollaboratorId
      )
        ? { ...contact, training: undefined }
        : contact,
    ),
    collaborators: departed.collaborators.map((collaborator) =>
      removedCollaboratorId
        ? mapPersonTrainings(collaborator, (training) =>
            training.instructorId === removedCollaboratorId ||
            training.technicianId === removedCollaboratorId
              ? undefined
              : training
          )
        : collaborator,
    ),
    network: secretLegendaryId
      ? {
          ...departed.network,
          secretLegendaries: {
            ...departed.network.secretLegendaries,
            [secretLegendaryId]: {
              ...departed.network.secretLegendaries[secretLegendaryId],
              status: "external",
              enrolledContactId: undefined,
            },
          },
        }
      : departed.network,
    tournaments: {
      ...departed.tournaments,
      immuneContactIds: departed.tournaments.immuneContactIds.filter((id) => id !== contactId),
    },
  };
}

function processMemberDepartures(
  state: GameState,
  now: number,
): GameState {
  if (state.school.activeMembers <= DEPARTURE_FREE_MEMBERS) return state;
  // «Il Mediatore» (20/10/2026): this school year nobody leaves.
  if (state.narrative.mediatorSchoolYear === getSchoolYear(state.school.currentMonth - 1)) return state;
  const collaboratorsByContactId = new Map(
    state.collaborators.map((collaborator) => [collaborator.contactId, collaborator]),
  );
  const immunityContext = {
    currentMonth: state.school.currentMonth,
    tournamentQualification: state.tournaments.qualification,
    activeMembers: state.school.activeMembers,
    agonistCourseGrantsStats: isAgonistCourseUnlocked(state.upgrades),
  };
  const riskReduction = getRenewalProtection(state).combined;
  const reductionById = new Map<string, number>();
  const eligibleMembers = state.contacts.filter((contact) => {
    if (contact.status !== "enrolled") return false;
    const collaborator = collaboratorsByContactId.get(contact.id);
    const immunity = getAthleteImmunityStatus(
      immunityContext,
      contact,
      collaborator ?? contact,
      Boolean(collaborator),
    );
    if (isAthleteImmuneFromDeparture(immunity, "annual-rollout")) return false;
    reductionById.set(contact.id, getYearlyRiskReduction(immunity, riskReduction));
    return true;
  });
  if (eligibleMembers.length === 0 && !state.memberGroups?.length) return state;

  let nextSeed = state.randomSeed;
  const departedIds = new Set<string>();
  for (const member of eligibleMembers) {
    const [roll, seedAfterRoll] = nextRandom(nextSeed);
    nextSeed = seedAfterRoll;
    const collaborator = collaboratorsByContactId.get(member.id);
    const forms = collaborator?.forms ?? member.forms;
    const departureChance = getMemberAnnualDepartureChance(
      forms,
      member.rarity,
      reductionById.get(member.id) ?? riskReduction,
    );
    if (roll < departureChance) departedIds.add(member.id);
  }
  const departed = eligibleMembers.filter((member) => departedIds.has(member.id));
  const materialUpdated: GameState = departedIds.size > 0
    ? departMembers({ ...state, randomSeed: nextSeed }, departedIds, true, "annual-rollout")
    : { ...state, randomSeed: nextSeed };
  const grouped = departGroupedMembers(materialUpdated, (group, reduction) =>
    getMemberAnnualDepartureChance(
      group.forms,
      group.rarity,
      reduction(riskReduction),
    ), state.school.activeMembers);
  const updated = grouped.state;
  const totalDeparted = departed.length + grouped.departed;
  if (totalDeparted === 0) return updated;
  const renewal = { departed: totalDeparted, before: state.school.activeMembers };
  const withNarrative: GameState = {
    ...updated,
    narrative: {
      ...updated.narrative,
      history: [
        ...updated.narrative.history,
        // One record per named member; with only grouped departures, one record without a name.
        ...(departed.length > 0 ? departed : [undefined]).map((member, index) => ({
          id: makeGameId("narrative", now, updated.narrative.history.length + index),
          definitionId: MISSED_RENEWAL_EVENT.id,
          title: MISSED_RENEWAL_EVENT.title,
          occurredAt: now,
          summary: MISSED_RENEWAL_EVENT.description,
          renewal,
          ...(member ? {
            person: {
              displayName: `${member.firstName} ${member.lastName}`,
              rarity: member.rarity,
            },
          } : {}),
        })),
      ].slice(-GAME_CONFIG.narrativeHistoryLimit),
    },
    statistics: {
      ...updated.statistics,
      narrativeEvents: updated.statistics.narrativeEvents + departed.length,
    },
  };
  // 4.1: departures are a number in the yearly digest (src/game/yearDigest.ts), no names.
  return withNarrative.collaborators.some((collaborator) => collaborator.assignment === "instructor")
    ? withNarrative
    : triggerTutorialScene(withNarrative, MEMBER_DEPARTURES_TUTORIAL_SCENE_ID);
}

export function collectFees(
  state: GameState,
  now: number,
  gainMultiplier: number,
  wallNow = now,
): GameState {
  if (now < state.school.nextFeeAt) return state;
  const periods = Math.floor((now - state.school.nextFeeAt) / GAME_CONFIG.gameMonthMs) + 1;
  let nextState = state;
  for (let period = 0; period < periods; period += 1) {
    const currentMonth = nextState.school.currentMonth;
    nextState = processTournamentAtMonthEnd(
      nextState,
      currentMonth,
      nextState.school.nextFeeAt,
    );
    const income = getMonthlyOperationalIncome(nextState);
    const earned = scaleCurrencyGain(income, gainMultiplier);
    const scale = income > 0 ? earned / income : 0;
    const incomeParts = Object.fromEntries(
      Object.entries(getMonthlyIncomeBySource(nextState)).map(([source, euros]) => [source, (euros ?? 0) * scale]),
    );
    nextState = {
      ...nextState,
      school: {
        ...withMonthlyIncome(nextState.school, earned, incomeParts),
        currentMonth: currentMonth + 1,
        nextFeeAt: nextState.school.nextFeeAt + GAME_CONFIG.gameMonthMs,
      },
      gadgets: resetGadgetMonthlyRevenueForMonth(
        nextState.gadgets,
        currentMonth + 1,
      ),
      // Dal primo evento del team in poi contano anche i mesi senza contatti.
      monthlyEventContacts: nextState.monthlyEventContacts && {
        total: 0,
        recent: [...nextState.monthlyEventContacts.recent, nextState.monthlyEventContacts.total].slice(-3),
      },
      statistics: recordIncomeBySource({
        ...nextState.statistics,
        eurosEarned: roundCurrency(nextState.statistics.eurosEarned + earned),
      }, incomeParts),
    };
    nextState = payDebtInstallment(nextState, currentMonth, now + period);
    // End of June: the departures land before the pagella closes the year, so it counts them (14/10/2026).
    if (isSchoolYearDepartureMonth(currentMonth)) {
      const departedBefore = nextState.statistics.membersDeparted;
      nextState = processMemberDepartures(nextState, now + period);
      nextState = recordCareer(nextState, {
        largestYearlyDeparture: nextState.statistics.membersDeparted - departedBefore,
      });
    }
    nextState = closeAnnualMonth(nextState, currentMonth, nextState.school.nextFeeAt - GAME_CONFIG.gameMonthMs);
    // A September crossed during catch-up still opens its notification now, not at its past game boundary.
    nextState = processSeptemberLightInflation(nextState, wallNow);
    nextState = processReptileCalendarTransition(nextState, now + period);
  }
  return nextState;
}
