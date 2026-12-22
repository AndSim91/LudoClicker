import type {
  AcquisitionEvent,
  CampaignEmail,
  Collaborator,
  Contact,
  PendingEmailOutcome,
  ScheduledTrial,
} from "./types";
import { hasAnyTraining, TRAINING_SLOTS, type SlottedPerson } from "./trainingSlots";
import { getLineage, indexById } from "./replaceById";

type TrainingPerson = Contact | Collaborator;

/** Earliest end among the running courses of a person (every slot). */
export function getPersonNextTrainingDeadline(person: TrainingPerson): number | undefined {
  let deadline: number | undefined;
  for (const slot of TRAINING_SLOTS) {
    const training = (person as SlottedPerson)[slot];
    if (!training || training.status === "waitingForEquipment") continue;
    if (deadline === undefined || training.completesAt < deadline) deadline = training.completesAt;
  }
  return deadline;
}

const activeEmailsCache = new WeakMap<CampaignEmail[], CampaignEmail[]>();
const sendingEmailsCache = new WeakMap<CampaignEmail[], CampaignEmail[]>();
const pendingOutcomesCache = new WeakMap<PendingEmailOutcome[], PendingEmailOutcome[]>();
const scheduledTrialsCache = new WeakMap<ScheduledTrial[], ScheduledTrial[]>();
const scheduledTrialsByStartCache = new WeakMap<ScheduledTrial[], ScheduledTrial[]>();
const completedTrialsCache = new WeakMap<ScheduledTrial[], ScheduledTrial[]>();
const completedTrialsByStartDayCache = new WeakMap<
  ScheduledTrial[],
  ReadonlyMap<number, ScheduledTrial[]>
>();
const dayTrialsCache = new WeakMap<
  ScheduledTrial[],
  Map<number, ScheduledTrial[]>
>();
const directEnrollmentContactsCache = new WeakMap<
  Contact[],
  WeakMap<ScheduledTrial[], { since: number; entries: Contact[] }>
>();
const runningEventsCache = new WeakMap<AcquisitionEvent[], AcquisitionEvent[]>();
const busyEventCollaboratorIdsCache = new WeakMap<AcquisitionEvent[], ReadonlySet<string>>();
const activeTrainingsCache = new WeakMap<TrainingPerson[], TrainingPerson[]>();
const waitingTrainingsCache = new WeakMap<
  Contact[],
  WeakMap<Collaborator[], TrainingPerson[]>
>();
const sendingEmailDeadlineCache = new WeakMap<CampaignEmail[], number>();
const pendingOutcomeDeadlineCache = new WeakMap<PendingEmailOutcome[], number>();
const scheduledTrialDeadlineCache = new WeakMap<ScheduledTrial[], number>();
const runningEventDeadlineCache = new WeakMap<AcquisitionEvent[], number>();
const trainingDeadlineCache = new WeakMap<TrainingPerson[], number>();
const contactsByIdCache = new WeakMap<Contact[], ReadonlyMap<string, Contact>>();
const availableContactCountCache = new WeakMap<Contact[], number>();
const contactsAwaitingEmailCountCache = new WeakMap<Contact[], number>();
const enrolledLegendaryContactsCache = new WeakMap<Contact[], Contact[]>();
const collaboratorsByIdCache = new WeakMap<Collaborator[], ReadonlyMap<string, Collaborator>>();
const collaboratorsByContactIdCache = new WeakMap<
  Collaborator[],
  ReadonlyMap<string, Collaborator>
>();
const instructorLoadsCache = new WeakMap<
  Contact[],
  WeakMap<Collaborator[], ReadonlyMap<string, number>>
>();

function cachedFilter<T extends object>(
  cache: WeakMap<T[], T[]>,
  values: T[],
  predicate: (value: T) => boolean,
): T[] {
  const cached = cache.get(values);
  if (cached) return cached;
  const filtered = values.filter(predicate);
  cache.set(values, filtered);
  return filtered;
}

function cacheDeadline<T extends object>(
  cache: WeakMap<T[], number>,
  values: T[],
  readTimestamp: (value: T) => number | undefined,
): number | undefined {
  const cached = cache.get(values);
  if (cached !== undefined) return cached === Infinity ? undefined : cached;
  let deadline = Infinity;
  for (const value of values) {
    const timestamp = readTimestamp(value);
    if (timestamp !== undefined && Number.isFinite(timestamp)) {
      deadline = Math.min(deadline, timestamp);
    }
  }
  cache.set(values, deadline);
  return deadline === Infinity ? undefined : deadline;
}

export function getActiveCampaignEmails(emails: CampaignEmail[]): CampaignEmail[] {
  return cachedFilter(
    activeEmailsCache,
    emails,
    (email) =>
      email.status === "writing" ||
      email.status === "readyToSend" ||
      email.status === "sending",
  );
}

export function getSendingEmails(emails: CampaignEmail[]): CampaignEmail[] {
  const activeEmails = getActiveCampaignEmails(emails);
  return cachedFilter(
    sendingEmailsCache,
    activeEmails,
    (email) => email.status === "sending",
  );
}

export function getNextSendingEmailDeadline(emails: CampaignEmail[]): number | undefined {
  return cacheDeadline(
    sendingEmailDeadlineCache,
    emails,
    (email) => email.status === "sending" ? email.sendCompletesAt : undefined,
  );
}

export function getPendingEmailOutcomes(
  outcomes: PendingEmailOutcome[],
): PendingEmailOutcome[] {
  // The collection contains active outcomes only. Caching its identity also lets
  // callers use it as a stable snapshot while a resolver creates a replacement.
  const cached = pendingOutcomesCache.get(outcomes);
  if (cached) return cached;
  pendingOutcomesCache.set(outcomes, outcomes);
  return outcomes;
}

export function getNextPendingEmailOutcomeDeadline(
  outcomes: PendingEmailOutcome[],
): number | undefined {
  return cacheDeadline(
    pendingOutcomeDeadlineCache,
    outcomes,
    (outcome) => outcome.waitForTutorialEvent ? undefined : outcome.resolvesAt,
  );
}

export function getScheduledTrials(trials: ScheduledTrial[]): ScheduledTrial[] {
  return cachedFilter(scheduledTrialsCache, trials, (trial) => trial.status === "scheduled");
}

export function getScheduledTrialsByStart(trials: ScheduledTrial[]): ScheduledTrial[] {
  const cached = scheduledTrialsByStartCache.get(trials);
  if (cached) return cached;
  const scheduled = getScheduledTrials(trials)
    .slice()
    .sort((left, right) => left.startsAt - right.startsAt);
  scheduledTrialsByStartCache.set(trials, scheduled);
  return scheduled;
}

export function getNextScheduledTrialDeadline(trials: ScheduledTrial[]): number | undefined {
  return cacheDeadline(
    scheduledTrialDeadlineCache,
    trials,
    (trial) => trial.status !== "scheduled"
      ? undefined
      : trial.equipmentUsed === undefined
        ? trial.startsAt
        : trial.resolvesAt,
  );
}

export function getCompletedTrialsByMostRecent(
  trials: ScheduledTrial[],
): ScheduledTrial[] {
  const cached = completedTrialsCache.get(trials);
  if (cached) return cached;
  const completed = trials
    .filter((trial) => trial.status === "completed")
    .sort((left, right) => right.resolvesAt - left.resolvesAt);
  completedTrialsCache.set(trials, completed);
  return completed;
}

function getLocalDayStart(timestamp: number): number {
  const date = new Date(timestamp);
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
}

export function getCompletedTrialsByStartDay(
  trials: ScheduledTrial[],
): ReadonlyMap<number, ScheduledTrial[]> {
  const cached = completedTrialsByStartDayCache.get(trials);
  if (cached) return cached;
  const byDay = new Map<number, ScheduledTrial[]>();
  for (const trial of trials) {
    if (trial.status !== "completed" && trial.status !== "cancelled") continue;
    const dayStart = getLocalDayStart(trial.startsAt);
    const dayTrials = byDay.get(dayStart);
    if (dayTrials) dayTrials.push(trial);
    else byDay.set(dayStart, [trial]);
  }
  completedTrialsByStartDayCache.set(trials, byDay);
  return byDay;
}

export function getDayTrials(
  trials: ScheduledTrial[],
  dayStart: number,
): ScheduledTrial[] {
  let byDay = dayTrialsCache.get(trials);
  if (!byDay) {
    byDay = new Map();
    dayTrialsCache.set(trials, byDay);
  }
  const cached = byDay.get(dayStart);
  if (cached) return cached;

  const dayTrials = [
    ...getScheduledTrialsByStart(trials),
    ...(getCompletedTrialsByStartDay(trials).get(dayStart) ?? []),
  ].sort((left, right) => left.startsAt - right.startsAt);
  byDay.set(dayStart, dayTrials);
  return dayTrials;
}

export function getDirectEnrollmentContacts(
  contacts: Contact[],
  trials: ScheduledTrial[],
  since = Number.NEGATIVE_INFINITY,
): Contact[] {
  let byTrials = directEnrollmentContactsCache.get(contacts);
  if (!byTrials) {
    byTrials = new WeakMap();
    directEnrollmentContactsCache.set(contacts, byTrials);
  }
  const cached = byTrials.get(trials);
  // Le schede in pausa possono richiedere un istante precedente a quello corrente.
  if (cached && cached.since <= since) {
    const { entries } = cached;
    if (!entries.length || entries[entries.length - 1].acquiredAt > since) return entries;
    return entries.filter((contact) => contact.acquiredAt > since);
  }

  const trialContactIds = new Set(trials.map((trial) => trial.contactId));
  const directEnrollments = contacts
    .filter((contact) => contact.acquiredAt > since && contact.status === "enrolled" && !trialContactIds.has(contact.id))
    .sort((left, right) =>
      right.acquiredAt - left.acquiredAt || left.id.localeCompare(right.id)
    );
  byTrials.set(trials, { since, entries: directEnrollments });
  return directEnrollments;
}

export function getRunningAcquisitionEvents(
  events: AcquisitionEvent[],
): AcquisitionEvent[] {
  return cachedFilter(runningEventsCache, events, (event) => event.status === "running");
}

const runningEventCountsCache = new WeakMap<AcquisitionEvent[], ReadonlyMap<AcquisitionEvent["definitionId"], number>>();

/** How many copies of each event are running (Eventi nel Multiverso allows more than one). */
export function getRunningEventCounts(
  events: AcquisitionEvent[],
): ReadonlyMap<AcquisitionEvent["definitionId"], number> {
  const cached = runningEventCountsCache.get(events);
  if (cached) return cached;
  const counts = new Map<AcquisitionEvent["definitionId"], number>();
  for (const event of getRunningAcquisitionEvents(events)) {
    counts.set(event.definitionId, (counts.get(event.definitionId) ?? 0) + 1);
  }
  runningEventCountsCache.set(events, counts);
  return counts;
}

export function getBusyEventCollaboratorIds(
  events: AcquisitionEvent[],
): ReadonlySet<string> {
  const cached = busyEventCollaboratorIdsCache.get(events);
  if (cached) return cached;
  const ids = new Set(
    getRunningAcquisitionEvents(events).flatMap(
      (event) => event.collaboratorId ? [event.collaboratorId] : [],
    ),
  );
  busyEventCollaboratorIdsCache.set(events, ids);
  return ids;
}

export function getNextRunningEventDeadline(events: AcquisitionEvent[]): number | undefined {
  return cacheDeadline(
    runningEventDeadlineCache,
    events,
    (event) => event.status === "running" ? event.resolvesAt : undefined,
  );
}

export function getPeopleInTraining<T extends TrainingPerson>(people: T[]): T[] {
  return cachedFilter(
    activeTrainingsCache as WeakMap<T[], T[]>,
    people,
    (person) => hasAnyTraining(person),
  );
}

export function getNextTrainingDeadline<T extends TrainingPerson>(
  people: T[],
): number | undefined {
  return cacheDeadline(
    trainingDeadlineCache as WeakMap<T[], number>,
    getPeopleInTraining(people),
    getPersonNextTrainingDeadline,
  );
}

export function getWaitingTrainingsByPriority(
  contacts: Contact[],
  collaborators: Collaborator[],
): TrainingPerson[] {
  let byCollaborators = waitingTrainingsCache.get(contacts);
  if (!byCollaborators) {
    byCollaborators = new WeakMap();
    waitingTrainingsCache.set(contacts, byCollaborators);
  }
  const cached = byCollaborators.get(collaborators);
  if (cached) return cached;
  const waiting = [
    ...getPeopleInTraining(contacts),
    ...getPeopleInTraining(collaborators),
  ].filter((person) => person.training?.status === "waitingForEquipment")
    .sort((left, right) =>
      (left.training?.startedAt ?? 0) - (right.training?.startedAt ?? 0) ||
      left.id.localeCompare(right.id)
    );
  byCollaborators.set(collaborators, waiting);
  return waiting;
}

export function getContactsById(contacts: Contact[]): ReadonlyMap<string, Contact> {
  const cached = contactsByIdCache.get(contacts);
  if (cached) return cached;
  const index = new Map<string, Contact>();
  for (const contact of contacts) index.set(contact.id, contact);
  contactsByIdCache.set(contacts, index);
  return index;
}

/** Le prove e i corsi vedono subito gli aggiornamenti del proprio gruppo.
 * Per pochi contatti usiamo la posizione già nota. Se le letture diventano
 * numerose, riutilizziamo l'indice dell'intera scuola senza copiarlo. */
export function createContactLookup(contacts: Contact[], updates: ReadonlyMap<string, Contact>) {
  let index = contactsByIdCache.get(contacts);
  let searches = 0;
  return {
    get(id: string): Contact | undefined {
      const updated = updates.get(id);
      if (updated) return updated;
      if (!index && ++searches > 8) index = getContactsById(contacts);
      return index ? index.get(id) : contacts[indexById(contacts, id)];
    },
  };
}

const isAvailable = (contact: Contact | undefined) => contact?.status === "available";
// ponytail: past this many steps up the lineage, a plain scan (chains are short in practice).
const MAX_LINEAGE_DEPTH = 64;

export function getAvailableContactCount(contacts: readonly Contact[], depth = 0): number {
  const cached = availableContactCountCache.get(contacts as Contact[]);
  if (cached !== undefined) return cached;
  // From the array it was made from (replaceById, appendItems): only the change is looked at.
  const lineage = depth < MAX_LINEAGE_DEPTH ? getLineage(contacts) : undefined;
  let count: number;
  if (lineage) {
    const parent = lineage.parent as readonly Contact[];
    count = getAvailableContactCount(parent, depth + 1);
    if (lineage.changed !== undefined) {
      count += Number(isAvailable(contacts[lineage.changed])) - Number(isAvailable(parent[lineage.changed]));
    } else if (lineage.appendedFrom !== undefined) {
      for (let index = lineage.appendedFrom; index < contacts.length; index += 1) count += Number(isAvailable(contacts[index]));
    }
  } else {
    count = 0;
    for (const contact of contacts) if (isAvailable(contact)) count += 1;
  }
  availableContactCountCache.set(contacts as Contact[], count);
  return count;
}

const firstAvailableCache = new WeakMap<readonly Contact[], number>();

/** Index of the first available contact (the next one to write to), or the length if none. */
export function getFirstAvailableContactIndex(contacts: readonly Contact[], depth = 0): number {
  const cached = firstAvailableCache.get(contacts);
  if (cached !== undefined) return cached;
  const scanFrom = (start: number) => {
    let index = start;
    while (index < contacts.length && !isAvailable(contacts[index])) index += 1;
    return index;
  };
  const lineage = depth < MAX_LINEAGE_DEPTH ? getLineage(contacts) : undefined;
  let first: number;
  if (!lineage) {
    first = scanFrom(0);
  } else {
    const parentFirst = getFirstAvailableContactIndex(lineage.parent as readonly Contact[], depth + 1);
    const changed = lineage.changed;
    if (lineage.appendedFrom !== undefined) {
      first = parentFirst < lineage.appendedFrom ? parentFirst : scanFrom(lineage.appendedFrom);
    } else if (changed === undefined || changed > parentFirst) {
      first = parentFirst;
    } else if (isAvailable(contacts[changed])) {
      first = changed;
    } else {
      first = changed < parentFirst ? parentFirst : scanFrom(changed + 1);
    }
  }
  firstAvailableCache.set(contacts, first);
  return first;
}

export function getContactsAwaitingEmailCount(contacts: Contact[]): number {
  const cached = contactsAwaitingEmailCountCache.get(contacts);
  if (cached !== undefined) return cached;
  let count = 0;
  for (const contact of contacts) {
    if (contact.status === "available" || contact.status === "writing") count += 1;
  }
  contactsAwaitingEmailCountCache.set(contacts, count);
  return count;
}

export function getEnrolledLegendaryContacts(contacts: Contact[]): Contact[] {
  return cachedFilter(
    enrolledLegendaryContactsCache,
    contacts,
    (contact) => contact.status === "enrolled" && contact.rarity === "legendary",
  );
}

export function getCollaboratorsById(
  collaborators: Collaborator[],
): ReadonlyMap<string, Collaborator> {
  const cached = collaboratorsByIdCache.get(collaborators);
  if (cached) return cached;
  const index = new Map(collaborators.map((collaborator) => [collaborator.id, collaborator]));
  collaboratorsByIdCache.set(collaborators, index);
  return index;
}

export function getCollaboratorsByContactId(
  collaborators: Collaborator[],
): ReadonlyMap<string, Collaborator> {
  const cached = collaboratorsByContactIdCache.get(collaborators);
  if (cached) return cached;
  const index = new Map(
    collaborators.map((collaborator) => [collaborator.contactId, collaborator]),
  );
  collaboratorsByContactIdCache.set(collaborators, index);
  return index;
}

export function getInstructorTeachingCounts(
  contacts: Contact[],
  collaborators: Collaborator[],
): ReadonlyMap<string, number> {
  let byCollaborators = instructorLoadsCache.get(contacts);
  if (!byCollaborators) {
    byCollaborators = new WeakMap();
    instructorLoadsCache.set(contacts, byCollaborators);
  }
  const cached = byCollaborators.get(collaborators);
  if (cached) return cached;

  const counts = new Map<string, number>();
  for (const person of [...getPeopleInTraining(contacts), ...getPeopleInTraining(collaborators)]) {
    const instructorId = person.training?.instructorId ??
      person.training?.requestedInstructorId;
    if (instructorId) counts.set(instructorId, (counts.get(instructorId) ?? 0) + 1);
  }
  byCollaborators.set(collaborators, counts);
  return counts;
}
