import { OfficialStatValue } from "../../components/common/OfficialStatValue";
import { getOfficialStatsVisibilityTier, isCourseXUnlocked } from "../../content/upgrades";
import { getContactPreparation, getHiddenStatsHint, hasUnlockedOfficialStats } from "../../game/athleteStats";
import { getFormBonusMultiplier } from "../../game/reputation";
import type { Collaborator, Contact, GameState } from "../../game/types";

/** Stessi requisiti per la scheda Onde e le colonne della modalità Outlook. */
export function CollaboratorStats({ collaborator, contact, state }: {
  collaborator: Collaborator;
  contact?: Contact;
  state: Pick<GameState, "network" | "upgrades">;
}) {
  const tier = getOfficialStatsVisibilityTier(state.upgrades);
  const stats = contact && hasUnlockedOfficialStats(collaborator.forms, tier)
    ? getContactPreparation(contact, collaborator.forms, isCourseXUnlocked(state.upgrades), collaborator, getFormBonusMultiplier(state))
    : undefined;
  return (
    <div className="collaborator-official-stats" data-label="Arena / Stile">
      {(["arena", "style"] as const).map(stat => (
        <span key={stat}>
          <small>{stat === "arena" ? "Arena" : "Stile"}</small>
          {stats ? <OfficialStatValue value={stats[stat]} /> : (
            <strong className="member-stat-locked" title={getHiddenStatsHint(tier)}>???</strong>
          )}
        </span>
      ))}
    </div>
  );
}
