import type { GymRarity } from "../../content/gymStages";
import type { GameState } from "../../game/types";
import { baseAppearance } from "../../game/athleteAppearance";
import { isSecretLegendaryId } from "../../game/legendaryAvailability";
import { getTrainingPhase } from "../../game/teacherTrainingFlow";
import { memberProfile } from "./memberProfile";
import { athleteProfile, type AthleteProfile } from "./athleteMotion";
import type { InstructorTeachingEntry } from "./instructorGroupPresentation";

export interface LessonProfile extends AthleteProfile {
  id: string;
  rarity: GymRarity;
  saber?: string;
}

/** Mantiene insieme corso, divisa, preferenze e rarità della stessa persona. */
export function lessonRoster(
  entries: readonly InstructorTeachingEntry[],
  contacts: GameState["contacts"],
  collaborators: GameState["collaborators"],
  limit: number,
  owned?: readonly string[],
): LessonProfile[] {
  const pupils: LessonProfile[] = [];
  if (!limit) return pupils;
  const attending: InstructorTeachingEntry[] = [];
  for (const entry of entries) {
    const phase = getTrainingPhase(entry.training);
    if (phase === "athlete" || phase === "agonist") attending.push(entry);
    if (attending.length === limit) break;
  }
  const ids = new Set(attending.map(entry => entry.contactId ?? entry.id));
  const members = new Map(contacts.filter(member => ids.has(member.id)).map(member => [member.id, member]));
  for (const entry of attending) {
    const id = entry.contactId ?? entry.id;
    const contact = members.get(id);
    const staff = entry.contactId ? collaborators.find(c => c.id === entry.id) : undefined;
    const secret = contact?.secretLegendaryId || isSecretLegendaryId(staff?.specialProfileId);
    const rarity = secret ? "secret-legendary" : contact?.rarity ?? staff?.rarity ?? "common";
    const preferences = staff?.formBranchPreferences ?? contact?.formBranchPreferences;
    const profile = contact
      ? memberProfile(contact, { forms: entry.forms ?? [], training: entry.training, formBranchPreferences: preferences }, "lesson", owned)
      : { ...athleteProfile(entry.forms ?? [], id, entry.training.formId, preferences, rarity),
          ...baseAppearance({ id, specialProfileId: staff?.specialProfileId, rarity: staff?.rarity }, owned) };
    pupils.push({ ...profile, id, rarity });
  }
  return pupils;
}
