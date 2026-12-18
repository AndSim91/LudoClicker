import { firstReptileVictory } from "../../../game/superbaHistory";
import type { GameState, ReptileAthlete } from "../../../game/types";
import { trainingBlade } from "../../people/athleteEquipment";
import { athleteProfile } from "../../people/athleteMotion";
import { memberProfile } from "../../people/memberProfile";

function winner(side: 0 | 1, person?: ReptileAthlete, state?: GameState) {
  const contact = person?.ownedContactId ? state?.contacts.find(c => c.id === person.ownedContactId) : undefined;
  const member = person?.ownedContactId ? state?.collaborators.find(c => c.contactId === person.ownedContactId) : undefined;
  if (contact) {
    const profile = memberProfile(contact, member ?? contact, "presentation", state?.appearancePurchases);
    return { ...profile, color: profile.saber };
  }
  const id = person?.ownedContactId ?? person?.id ?? (side ? "marco-7" : "alice-4");
  const rarity = person?.secretLegendaryId ? "secret-legendary" : person?.rarity ?? "common";
  const profile = athleteProfile(member?.forms ?? ["form-5-long"], id, undefined, member?.formBranchPreferences, rarity);
  return { ...profile, color: trainingBlade(profile.uniform, rarity, id) };
}

// La LudoWiki ripropone la coppia del concept, senza i nomi del salvataggio.
export const SAMPLE_PAIR = [winner(0), winner(1)] as const;
export type Winner = typeof SAMPLE_PAIR[number];

export function reptileWinners(state: GameState) {
  const victory = firstReptileVictory(state);
  const recap = state.tournaments.reptile.latestRecap;
  const entry = victory?.entry;
  // Un riepilogo successivo può riutilizzare lo stesso identificativo della squadra.
  const team = entry && recap?.schoolYear === entry.schoolYear
    ? recap.teams.find(t => t.id === entry.teamId && t.home)
    : undefined;
  return {
    logo: victory?.edition?.logo,
    names: entry?.athleteNames,
    pair: team ? [winner(0, team.athletes[0], state), winner(1, team.athletes[1], state)] as const : SAMPLE_PAIR,
  };
}

export type ReptileWinners = ReturnType<typeof reptileWinners>;
