import { createProspectEmail } from "../../content/prospectDirectory";
import { createInitialUpgradeLevels } from "../../content/upgrades";
import {
  createSecretLegendaryProgress,
  isCataloguedLegendaryId,
  isSecretLegendaryId,
} from "../legendaryAvailability";
import { syncCourseXTitles } from "../courseXTitles";
import { resolveBladeChoice } from "../athleteAppearance";
import { releaseSwords } from "../equipment";
import { getEnrolledLegendaryContacts } from "../runtimeIndexes";
import type { Contact } from "../types";
import { normalizeCourseXTraining } from "./teacherTraining";
import type { MigratableState } from "./types";

const LEGACY_SYSTEM_SENDER = "Sistema Oggetto: Nuovi Iscritti";

const LEGACY_PROSPECT_EMAIL_DOMAIN = /@(?:esempio\.test|gspot\.com)$/i;

function demoteLegendaryContact(contact: Contact): Contact {
  const ordinaryContact = { ...contact };
  delete ordinaryContact.specialProfileId;
  delete ordinaryContact.secretLegendaryId;
  return { ...ordinaryContact, rarity: "ultra-rare" };
}

function getLegendaryContactPriority(state: MigratableState, contact: Contact): number {
  const statusPriority: Record<Contact["status"], number> = {
    enrolled: 6_000,
    trialScheduled: 5_000,
    writing: 4_000,
    invited: 3_000,
    available: 2_000,
    lost: 1_000,
    departed: 0,
  };
  const activeTrial = state.scheduledTrials?.some(
    (trial) => trial.contactId === contact.id && trial.status === "scheduled",
  );
  const collaborator = state.collaborators?.some(
    (candidate) => candidate.contactId === contact.id,
  );
  const secretEnrollment = contact.secretLegendaryId
    ? state.network?.secretLegendaries?.[contact.secretLegendaryId]?.enrolledContactId === contact.id
    : false;
  return statusPriority[contact.status] +
    (activeTrial ? 10_000 : 0) +
    (collaborator ? 100 : 0) +
    (secretEnrollment ? 20_000 : 0);
}

function normalizeLegendaryAssignments(state: MigratableState): MigratableState {
  if (!state.contacts) return state;

  const canonicalContactByProfile = new Map<string, Contact>();
  for (const contact of state.contacts) {
    if (!isCataloguedLegendaryId(contact.specialProfileId)) continue;
    const current = canonicalContactByProfile.get(contact.specialProfileId);
    if (
      !current ||
      getLegendaryContactPriority(state, contact) > getLegendaryContactPriority(state, current)
    ) {
      canonicalContactByProfile.set(contact.specialProfileId, contact);
    }
  }

  const contacts = state.contacts.map((contact) => {
    if (
      !isCataloguedLegendaryId(contact.specialProfileId) ||
      canonicalContactByProfile.get(contact.specialProfileId)?.id !== contact.id
    ) {
      return contact.rarity === "legendary" || contact.specialProfileId || contact.secretLegendaryId
        ? demoteLegendaryContact(contact)
        : contact;
    }
    if (isSecretLegendaryId(contact.specialProfileId)) {
      return {
        ...contact,
        rarity: "legendary" as const,
        secretLegendaryId: contact.specialProfileId,
      };
    }
    const standardLegendary = { ...contact };
    delete standardLegendary.secretLegendaryId;
    // Anche per i salvataggi già alla versione corrente, senza avanzare la rotazione.
    if (contact.appearance) {
      const choice = resolveBladeChoice(contact, contact.appearance);
      if (choice) standardLegendary.appearance = choice.appearance;
    }
    return { ...standardLegendary, rarity: "legendary" as const };
  });

  let released = 0;
  // Il titolo di Corso X vale anche da allievo nei salvataggi già alla versione corrente.
  const collaborators = state.collaborators?.map((saved) => {
    const collaborator = normalizeCourseXTraining(syncCourseXTitles(saved));
    if (saved.training?.formId === "course-x" && !collaborator.training &&
        saved.training.status !== "waitingForEquipment") {
      released += saved.training.equipmentUsed ?? 0;
    }
    const canonicalContact = collaborator.specialProfileId
      ? canonicalContactByProfile.get(collaborator.specialProfileId)
      : undefined;
    if (
      !isCataloguedLegendaryId(collaborator.specialProfileId) ||
      canonicalContact?.id !== collaborator.contactId
    ) {
      if (collaborator.rarity !== "legendary" && !collaborator.specialProfileId) {
        return collaborator;
      }
      const ordinaryCollaborator = { ...collaborator };
      delete ordinaryCollaborator.specialProfileId;
      return { ...ordinaryCollaborator, rarity: "ultra-rare" as const };
    }
    return { ...collaborator, rarity: "legendary" as const };
  });

  const encounteredProfileIds = [
    ...(state.legendaryCollaborators?.encounteredProfileIds ?? []),
    ...canonicalContactByProfile.keys(),
  ].filter(isCataloguedLegendaryId);
  const enrolledProfileIds = [
    ...(state.legendaryCollaborators?.enrolledProfileIds ?? []),
    ...contacts.flatMap((contact) =>
      contact.status === "enrolled" && contact.specialProfileId
        ? [contact.specialProfileId]
        : [],
    ),
  ].filter(isCataloguedLegendaryId);
  const legendaryProfileByContactId = new Map(
    contacts.flatMap((contact) => contact.specialProfileId
      ? [[contact.id, contact.specialProfileId] as const]
      : []),
  );
  const activeTrialProfiles = new Set<string>();
  const specialTrials = new Set(state.scheduledTrials?.flatMap((trial) =>
    trial.status === "scheduled" && trial.secretLegendaryId ? [trial.contactId] : []));
  const scheduledTrials = state.scheduledTrials?.filter((trial) => {
    if (trial.status !== "scheduled") return true;
    const profileId = legendaryProfileByContactId.get(trial.contactId);
    if (!profileId) return true;
    if (activeTrialProfiles.has(profileId) || (!trial.secretLegendaryId && specialTrials.has(trial.contactId))) {
      released += trial.equipmentUsed ?? 0;
      return false;
    }
    activeTrialProfiles.add(profileId);
    return true;
  });

  return {
    ...state,
    contacts,
    collaborators,
    scheduledTrials,
    equipment: released && state.equipment ? releaseSwords(state.equipment, released) : state.equipment,
    legendaryCollaborators: state.legendaryCollaborators
      ? {
          ...state.legendaryCollaborators,
          encounteredProfileIds: [...new Set(encounteredProfileIds)],
          enrolledProfileIds: [...new Set(enrolledProfileIds)],
        }
      : state.legendaryCollaborators,
  };
}

export function normalizeLegacySave(state: MigratableState): MigratableState {
  let migrated = state;

  if (migrated.contacts?.some((contact) => LEGACY_PROSPECT_EMAIL_DOMAIN.test(contact.email))) {
    migrated = {
      ...migrated,
      contacts: migrated.contacts.map((contact, index) =>
        LEGACY_PROSPECT_EMAIL_DOMAIN.test(contact.email)
          ? {
              ...contact,
              email: createProspectEmail(
                contact.email.split("@")[0],
                index,
              ),
            }
          : contact,
      ),
    };
  }

  if (migrated.contacts?.some((contact) => /\.\d+@/.test(contact.email))) {
    migrated = {
      ...migrated,
      contacts: migrated.contacts.map((contact) => ({
        ...contact,
        email: contact.email.replace(/\.\d+(?=@)/, ""),
      })),
    };
  }

  // ponytail: rinomina del gioco (10/10/2026), il mittente è salvato nel messaggio di benvenuto.
  if (migrated.messages?.some((message) => message.sender === LEGACY_SYSTEM_SENDER)) {
    migrated = {
      ...migrated,
      messages: migrated.messages.map((message) =>
        message.sender === LEGACY_SYSTEM_SENDER ? { ...message, sender: "Sistema LudoClicker" } : message),
    };
  }

  if (!migrated.profile) {
    migrated = {
      ...migrated,
      profile: { displayName: "" },
    };
  }

  if (migrated.automation) {
    migrated = {
      ...migrated,
      automation: {
        ...migrated.automation,
        autoTeachingEnabled: migrated.automation.autoTeachingEnabled ?? true,
      },
    };
  }

  // Nei vecchi salvataggi mancavano i premi e il pubblico iniziale. I due totali
  // si sovrappongono: la scuola attuale è un minimo certo, non un importo da sommare.
  if (typeof migrated.school?.followers === "number" &&
      typeof migrated.statistics?.socialFollowersGained === "number" &&
      migrated.statistics.socialFollowersGained < migrated.school.followers) {
    migrated = {
      ...migrated,
      statistics: { ...migrated.statistics, socialFollowersGained: migrated.school.followers },
    };
  }

  // A new upgrade starts at level 0 in every save, also one already at the current version.
  if (migrated.upgrades) {
    migrated = { ...migrated, upgrades: { ...createInitialUpgradeLevels(), ...migrated.upgrades } };
  }

  migrated = normalizeLegendaryAssignments(migrated);
  if (!migrated.network) return migrated;

  // A return through an ordinary trial used to leave the athlete external in the Network.
  const secretLegendaries = createSecretLegendaryProgress(migrated.network.secretLegendaries);
  for (const contact of getEnrolledLegendaryContacts(migrated.contacts ?? [])) {
    const id = contact.secretLegendaryId;
    if (id && secretLegendaries[id].status === "external") {
      secretLegendaries[id] = { ...secretLegendaries[id], status: "enrolled", enrolledContactId: contact.id };
    }
  }
  return { ...migrated, network: { ...migrated.network, secretLegendaries } };
}
