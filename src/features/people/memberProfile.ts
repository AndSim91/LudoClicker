import { baseAppearance, canChooseColors } from "../../game/athleteAppearance";
import { unlockedItem } from "../../game/appearanceShop";
import type { Contact, FormId } from "../../game/types";
import { trainingBlade } from "./athleteEquipment";
import { athleteProfile, practiceProfile } from "./athleteMotion";

export type Student = Pick<Contact, "training" | "formBranchPreferences"> & { forms: readonly FormId[] };
export type Member = Pick<Contact, "id" | "rarity" | "specialProfileId" | "secretLegendaryId" | "gender" | "appearance" | "favorite">
  & Partial<Pick<Contact, "firstName">>;

/** L'identità resta sul contatto. Il percorso aggiornato può essere sul collaboratore. */
export function memberProfile(contact: Member, student: Student,
  mode: "presentation" | "practice" | "lesson" = "presentation", owned?: readonly string[]) {
  const { id, appearance } = contact;
  const { forms, training, formBranchPreferences } = student;
  const rarity = contact.secretLegendaryId ? "secret-legendary" : contact.rarity;
  const getProfile = mode === "practice" ? practiceProfile : athleteProfile;
  const profile = getProfile(forms, id, mode === "presentation" ? undefined : training?.formId, formBranchPreferences, rarity);
  const base = baseAppearance(contact, owned);
  const unlocked = canChooseColors(forms);
  // Solo la dotazione propria dell'atleta è sempre disponibile. Le scelte
  // salvate prima dell'introduzione dello shop ritornano al relativo sblocco.
  const hair = appearance?.hair && unlockedItem(owned, "hair", appearance.hair) ? appearance.hair : base.hair;
  const uniform = unlocked && appearance?.tunic && unlockedItem(owned, "tunic", appearance.tunic)
    ? appearance.tunic : profile.uniform;
  const saber = unlocked && appearance?.blade && unlockedItem(owned, "blade", appearance.blade)
    ? appearance.blade : trainingBlade(uniform, rarity, id);
  const hilt = contact.favorite && unlocked && appearance?.hilt && unlockedItem(owned, "hilt", appearance.hilt)
    ? appearance.hilt : undefined;
  return { ...profile, id, gender: base.gender, hair, uniform, saber, hilt };
}

export type MemberProfile = ReturnType<typeof memberProfile>;
