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

export function CollaboratorMasterySummary({
  state,
  collaborator,
  defaultOpen = false,
}: {
  state: GameState;
  collaborator: Collaborator;
  defaultOpen?: boolean;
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
      aria-label={`Maestrie di ${collaborator.displayName}`}
      open={defaultOpen || undefined}
    >
      <summary>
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
      </summary>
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
      <div className="mastery-grid">
        {visibleRoles.map((role) => {
          const progress = getCollaboratorMasteryProgress(mastery[role]);
          const active = collaborator.assignment === role;
          const xpLabel = progress.nextXp === undefined
            ? `${progress.currentXp} XP`
            : `${progress.currentXp}/${progress.nextXp} XP`;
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
