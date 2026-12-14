import { isCourseXUnlocked } from "../content/upgrades";
import { getContactPreparation } from "./athleteStats";
import { getCareer, getSchoolHistory } from "./career";
import { getFormBonusMultiplier } from "./reputation";
import { getCollaboratorsByContactId } from "./runtimeIndexes";
import type { Contact, GameState } from "./types";

/** Tutta la scuola, inclusi gli insegnanti e gli iscritti rimasti fuori dai sei. */
function getStrongestAthlete(state: GameState) {
  const staff = getCollaboratorsByContactId(state.collaborators);
  const courseX = isCourseXUnlocked(state.upgrades);
  const multiplier = getFormBonusMultiplier(state);
  let best: { contact: Contact; power: number } | undefined;
  for (const contact of state.contacts) {
    if (contact.status !== "enrolled") continue;
    const teacher = staff.get(contact.id);
    const { arena, style } = getContactPreparation(contact, teacher?.forms ?? contact.forms, courseX, teacher, multiplier);
    const power = arena + style;
    if (!best || power > best.power) {
      best = { contact, power };
    }
  }
  return best?.contact;
}

export function getFinaleStats(state: GameState) {
  const career = getCareer(state);
  const current = getSchoolHistory(state, state.automation.lastProcessedAt);
  const months = (career.previousSchoolMonths ?? 0) + current.months;
  const schools = state.network.schoolCount + 1;
  const athlete = getStrongestAthlete(state);
  return {
    schools,
    // Nei vecchi salvataggi non si può ricostruire la durata delle scuole già chiuse.
    firstTrackedSchool: schools - (career.schoolsRecorded ?? 0),
    months: Math.floor(months + 1e-9),
    superbaWins: (career.previousSuperbaWins ?? 0) + current.superbaWins,
    strongest: athlete ? `${athlete.firstName} ${athlete.lastName}` : undefined,
    strongestRarity: athlete?.rarity,
    strongestSecretId: athlete?.secretLegendaryId,
  };
}
