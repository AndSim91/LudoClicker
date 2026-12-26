import { Award, ChevronRight } from "lucide-react";
import { ProgressBar } from "../../components/common/ProgressBar";
import {
  COLLABORATOR_MASTERY_ROLES,
  createInitialCollaboratorMastery,
  getCollaboratorMasteryRoleLabel,
  getCollaboratorMasteryProgress,
} from "../../content/mastery";
import { getExcellenceBonus, getTutoringBonus } from "../../game/sectorMastery";
import { getUpgradeEffectTotal } from "../../content/upgrades";
import { formatPercent } from "../../shared/formatters";
import type { Collaborator, GameState } from "../../game/types";
import { PhoneSectorIcon } from "./PhoneSectorPanel";

export function CollaboratorMasterySummary({
  state,
  collaborator,
  defaultOpen = false,
  group,
}: {
  state: GameState;
  collaborator: Collaborator;
  defaultOpen?: boolean;
  group?: string;
}) {
  const { social: socialUnlocked, gadget: gadgetUnlocked } = state.unlocks;
  const mastery = collaborator.mastery ?? createInitialCollaboratorMastery();
  const visibleRoles = COLLABORATOR_MASTERY_ROLES.filter(
    (role) => role !== "gadget" || gadgetUnlocked,
  );
  const activeRole = collaborator.assignment;
  const activeProgress = activeRole
    ? getCollaboratorMasteryProgress(mastery[activeRole])
    : undefined;
  const tutoring = getTutoringBonus(state, collaborator);
  const excellence = getExcellenceBonus(state, collaborator);
  const perLegend = getUpgradeEffectTotal(state.upgrades, "productivityPerLegend");
  const activeXpLabel = activeProgress?.nextXp === undefined
    ? `${activeProgress?.currentXp ?? 0} XP`
    : `${activeProgress.currentXp}/${activeProgress.nextXp} XP`;

  return (
    <details
      className="collaborator-mastery"
      name={group}
      aria-label={`Maestrie di ${collaborator.displayName}`}
      open={defaultOpen || undefined}
    >
      {group ? (
        <summary>
          <Award aria-hidden="true" /> Maestrie
          <b>{activeProgress?.definition.name}</b>
          <ChevronRight className="staff-chevron" aria-hidden="true" />
        </summary>
      ) : <summary>
        <span>Maestria operativa</span>
        <strong>
          {activeRole && activeProgress
            ? `${getCollaboratorMasteryRoleLabel(activeRole, socialUnlocked)} · ${activeProgress.definition.name}`
            : "Assegna un ruolo per iniziare"}
        </strong>
        <small>
          {activeProgress
            ? `${activeXpLabel} · +${Math.round(activeProgress.definition.multiplier * 100)}%`
            : `${visibleRoles.length} percorsi disponibili`}
        </small>
      </summary>}
      {activeRole && getUpgradeEffectTotal(state.upgrades, "tutoringExperienceBonus") > 0 && (
        <small>
          Tutoraggio · {tutoring > 0 ? `+${formatPercent(tutoring)} esperienza`
            : activeProgress?.nextXp === undefined ? "Grado massimo raggiunto"
            : "Serve un collega di grado superiore"}
        </small>
      )}
      {activeRole && perLegend > 0 && (
        <small>
          Scuola di eccellenza · {excellence > 0 ? `+${formatPercent(excellence)} produttività`
            : activeProgress?.nextXp === undefined ? `+${formatPercent(perLegend)} ai colleghi`
            : "Serve un collega di grado Leggenda"}
        </small>
      )}
      <div className={group ? "staff-ranks" : "mastery-grid"}>
        {visibleRoles.map((role) => {
          const progress = getCollaboratorMasteryProgress(mastery[role]);
          const active = collaborator.assignment === role;
          const xpLabel = progress.nextXp === undefined
            ? `${progress.currentXp} XP`
            : `${progress.currentXp}/${progress.nextXp} XP`;
          if (group) return (
            <div key={role} className={active ? "is-current" : undefined}>
              <PhoneSectorIcon role={role} social={socialUnlocked} />
              {getCollaboratorMasteryRoleLabel(role, socialUnlocked)}
              <small>{xpLabel}</small>
              <b>{progress.definition.name}</b>
              <span>+{Math.round(progress.definition.multiplier * 100)}%</span>
              <ProgressBar className="mastery-track" value={progress.progress} ariaHidden />
            </div>
          );
          return (
            <div
              className={active ? "mastery-entry active" : "mastery-entry"}
              key={role}
              title={`${getCollaboratorMasteryRoleLabel(role, socialUnlocked)}: ${progress.definition.name}, ${xpLabel}`}
            >
              <strong>{progress.definition.name}</strong>
              <small>
                {getCollaboratorMasteryRoleLabel(role, socialUnlocked)} · +{Math.round(progress.definition.multiplier * 100)}% · {xpLabel}
              </small>
              <ProgressBar className="mastery-track" value={progress.progress} ariaHidden />
            </div>
          );
        })}
      </div>
    </details>
  );
}
