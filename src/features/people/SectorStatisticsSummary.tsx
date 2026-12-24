import { FORM_DEFINITIONS } from "../../content/forms";
import { SOCIAL_EVENT_RATE } from "../../content/social";
import { isCourseXUnlocked } from "../../content/upgrades";
import {
  getMonthlySocialIncome,
  getSocialDoubleFollowerChance,
  getSocialEventPromotionBonus,
  getSocialFollowerChance,
} from "../../game/social";
import { useGameStateSlices } from "../../game/GameStateContext";
import type { Collaborator, CollaboratorMasteryRole, GameState } from "../../game/types";
import { formatPercent, formatWholeCurrency } from "../../shared/formatters";
import { getInstructorCoverageForms } from "./instructorGroupPresentation";
import { emailConversion, eventConversion, monthlyGadgetSales, ratio, swordMetrics } from "./sectorMetrics";

export interface SectorStatistic {
  label: string;
  value: string;
  detail?: string;
}

function formatCount(value: number): string {
  return value.toLocaleString("it-IT");
}

function getSectorStatistics(
  state: GameState,
  role: CollaboratorMasteryRole,
  collaborators: readonly Collaborator[],
): SectorStatistic[] {
  if (role === "writing") {
    if (state.unlocks.social) {
      return [
        { label: "Follower", value: formatCount(state.school.followers) },
        {
          label: "Nuovo follower",
          value: formatPercent(getSocialFollowerChance(state.upgrades)),
          detail: getSocialDoubleFollowerChance(state.upgrades) > 0
            ? `${formatPercent(getSocialDoubleFollowerChance(state.upgrades))} doppio`
            : undefined,
        },
        {
          label: "Promozione eventi",
          value: `+${formatPercent(getSocialEventPromotionBonus(
            state.school.followers,
          ))}`,
          detail: `${SOCIAL_EVENT_RATE} · nessun limite`,
        },
        {
          label: "Sponsorizzazioni",
          value: formatWholeCurrency(getMonthlySocialIncome(state)),
          detail: "al mese",
        },
      ];
    }

    return [
      { label: "Email inviate", value: formatCount(state.statistics.emailsSent) },
      { label: "Prove prenotate", value: formatCount(state.statistics.trialsBooked) },
      {
        label: "Conversione",
        value: formatPercent(emailConversion(state.statistics)),
      },
      {
        label: "Caratteri automatici",
        value: formatCount(state.statistics.automatedCharacters),
      },
    ];
  }

  if (role === "events") {
    return [
      { label: "Eventi completati", value: formatCount(state.statistics.eventsCompleted) },
      { label: "Persone incontrate", value: formatCount(state.statistics.peopleMet) },
      { label: "Contatti ottenuti", value: formatCount(state.statistics.contactsAcquired) },
      {
        label: "Conversione",
        value: formatPercent(eventConversion(state.statistics)),
      },
    ];
  }

  if (role === "equipment") {
    const { available, ready, wear } = swordMetrics(state.equipment);
    return [
      {
        label: "Spade libere",
        value: `${formatCount(available)}/${formatCount(state.equipment.totalSwords)}`,
      },
      {
        label: "Spade pronte",
        value: formatPercent(ready),
      },
      {
        label: "Usura",
        value: formatPercent(wear),
      },
      {
        label: "Spade riparate",
        value: formatCount(state.statistics.maintenanceCompleted),
      },
    ];
  }

  if (role === "gadget") {
    const { sold, earned } = monthlyGadgetSales(state);
    return [
      { label: "Pezzi del mese", value: sold === undefined ? "—" : formatCount(sold) },
      { label: "Ricavi del mese", value: formatWholeCurrency(earned) },
    ];
  }

  const courseXUnlocked = isCourseXUnlocked(state.upgrades);
  const coveredForms = getInstructorCoverageForms(collaborators, courseXUnlocked).length;
  const availableForms = FORM_DEFINITIONS.filter(
    (definition) => courseXUnlocked || definition.id !== "course-x",
  ).length;
  return [
    { label: "Forme coperte", value: formatCount(coveredForms) },
    {
      label: "Copertura",
      value: formatPercent(ratio(coveredForms, availableForms)),
    },
    { label: "Prove completate", value: formatCount(state.statistics.trialsCompleted) },
    {
      label: "Conversione",
      value: formatPercent(ratio(
        state.statistics.membersEnrolled,
        state.statistics.trialsCompleted,
      )),
    },
  ];
}

export function SectorStatisticsSummary({
  state: stateOverride,
  role,
  collaborators,
}: {
  state?: GameState;
  role: CollaboratorMasteryRole;
  collaborators: readonly Collaborator[];
}) {
  const state = useGameStateSlices(
    ["equipment", "gadgets", "school", "statistics", "unlocks", "upgrades"],
    stateOverride,
  );
  return getSectorStatistics(state, role, collaborators).map((statistic) => (
    <span
      className="sector-panel-stat"
      key={statistic.label}
      title={`${statistic.label}: ${statistic.value}${statistic.detail ? ` · ${statistic.detail}` : ""}`}
    >
      <strong>{statistic.value}</strong>
      <small>{statistic.label}</small>
      {statistic.detail ? <em>{statistic.detail}</em> : null}
    </span>
  ));
}
