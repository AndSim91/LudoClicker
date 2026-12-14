import { getOfficialStatsVisibilityTier, isCourseXUnlocked } from "../content/upgrades";
import { getAthleteTournamentStats, hasCompletedFormOne, hasUnlockedOfficialStats } from "./athleteStats";
import { getFormBonusMultiplier } from "./reputation";
import { getCollaboratorsByContactId } from "./runtimeIndexes";
import type { Contact, FormId, GameState } from "./types";

export interface Challenger {
  id: string;
  name: string;
  rarity?: Contact["rarity"] | "secret-legendary";
  arena: number;
  style: number;
  visible: boolean;
  forms: readonly FormId[];
  experience: number;
}

type Roster = Pick<GameState, "contacts" | "collaborators" | "upgrades" | "network">;

/** L'anteprima calcola solo la preparazione, senza consumare numeri casuali. */
export function getChallengers(state: Roster, contacts: readonly Contact[] = state.contacts): Challenger[] {
  const staff = getCollaboratorsByContactId(state.collaborators);
  const x = isCourseXUnlocked(state.upgrades);
  const multiplier = getFormBonusMultiplier(state);
  const tier = getOfficialStatsVisibilityTier(state.upgrades);
  return contacts.flatMap((contact) => {
    const teacher = staff.get(contact.id);
    const forms = teacher?.forms ?? contact.forms;
    if (contact.status !== "enrolled" || !hasCompletedFormOne(forms)) return [];
    const { arena, style, tournamentExperience } = getAthleteTournamentStats(contact, forms, x, teacher, multiplier);
    return [{
      id: contact.id, name: `${contact.firstName} ${contact.lastName}`, arena, style,
      rarity: contact.secretLegendaryId ? "secret-legendary" as const : contact.rarity,
      visible: hasUnlockedOfficialStats(forms, tier),
      forms, experience: tournamentExperience,
    }];
  });
}
