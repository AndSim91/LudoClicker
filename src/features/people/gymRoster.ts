import { getGymSaberRarities, type GymRarity, type GymRarityCounts } from "../../content/gymStages";
import type { Collaborator, Contact, MemberGroup } from "../../game/types";
import { memberProfile } from "./memberProfile";
import { trainingBlade } from "./athleteEquipment";
import { NOVICE, practiceProfile, type AthleteProfile } from "./athleteMotion";
import { athleteRank } from "./athleteUniform";

export interface GymAthlete extends AthleteProfile {
  id: string;
  saber: string;
}
export type GymSeat = (turn: number) => GymAthlete;
export type GymPair = [GymAthlete, GymAthlete];

type Student = Pick<Contact, "forms" | "training" | "formBranchPreferences">;
type Enrolment = Pick<Contact, "id" | "status" | "rarity" | "secretLegendaryId" | "specialProfileId" | "appearance" | "gender">
  & Partial<Pick<Contact, "firstName">> & Student;
type Rank = ReturnType<typeof athleteRank>;

interface Entry {
  contact?: Enrolment;
  id: string;
  student: Student;
  rarity: GymRarity;
  count: number;
}

function pool() {
  return { entries: [] as Entry[], counts: {} as GymRarityCounts, count: 0, seats: 0 };
}
type Pool = ReturnType<typeof pool>;

function athlete(entry: Entry, offset: number): GymAthlete {
  if (entry.contact) return memberProfile(entry.contact, entry.student, "practice");
  const { forms, training, formBranchPreferences } = entry.student;
  const id = "count" in entry.student ? `${entry.id}-${offset}` : entry.id;
  const profile = practiceProfile(forms, id, training?.formId, formBranchPreferences, entry.rarity);
  return { ...profile, id, saber: trainingBlade(profile.uniform, entry.rarity, id) };
}

// Ogni posto ha una fila disgiunta. Il primo giro dà visibilità alle rarità
// presenti nel grado. Poi entrano gli altri iscritti, senza espandere i gruppi.
function rotation({ seats, entries, counts, count }: Pool): GymSeat[] {
  if (!seats) return [];
  const picks = getGymSaberRarities(counts, seats);
  const taken: GymRarityCounts = {};
  const first = picks.map((rarity) => {
    // Centri di intervalli uguali, così anche gli ultimi iscritti e i gruppi
    // contribuiscono alla varietà delle armi a parità di grado e rarità.
    const n = picks.filter((pick) => pick === rarity).length;
    const i = taken[rarity] ?? 0;
    taken[rarity] = i + 1;
    let index = Math.floor((i + .5) * counts[rarity]! / n) - i;
    const entry = entries.find((item) => {
      if (item.rarity !== rarity) return false;
      if (index < item.count) return true;
      index -= item.count;
      return false;
    })!;
    const person = athlete(entry, entry.count - 1);
    entry.count--;
    return person;
  });
  return first.map((person, slot) => {
    const size = 1 + Math.floor((count - 1 - slot) / seats);
    return (turn) => {
      const round = turn % size;
      if (round === 0) return person;
      let index = slot + seats * (round - 1);
      for (const entry of entries) {
        if (index < entry.count) return athlete(entry, index);
        index -= entry.count;
      }
      return person;
    };
  });
}

// Ad ogni posto (prima chi combatte, poi chi aspetta) scegli il grado più
// sotto la propria quota. Le due file rispecchiano così la stessa scuola.
export function gymRoster(
  contacts: readonly Enrolment[],
  collaborators: readonly (Student & Pick<Collaborator, "contactId">)[],
  groups: readonly MemberGroup[],
  slots: number,
): GymSeat[] {
  if (!slots) return [];
  const byContact = new Map(collaborators.map((student) => [student.contactId, student]));
  const ranks: Record<Rank, Pool> = { novice: pool(), initiate: pool(), academic: pool() };
  let total = 0;
  function add(entry: Entry) {
    const rank = athleteRank(entry.student.forms, entry.student.training?.formId);
    const bucket = ranks[rank];
    bucket.entries.push(entry);
    bucket.count += entry.count;
    bucket.counts[entry.rarity] = (bucket.counts[entry.rarity] ?? 0) + entry.count;
    total += entry.count;
  }
  for (const contact of contacts) {
    if (contact.status !== "enrolled") continue;
    add({
      contact, id: contact.id, student: byContact.get(contact.id) ?? contact, count: 1,
      rarity: contact.secretLegendaryId ? "secret-legendary" : contact.rarity,
    });
  }
  groups.forEach((group, i) => {
    if (group.count > 0) add({ id: `group-${i}`, student: group, rarity: group.rarity, count: group.count });
  });

  const pools = Object.values(ranks);
  const order = Array.from({ length: Math.min(total, slots) }, (_, i) => {
    const deficit = (p: Pool) => (i + 1) * p.count - p.seats * total;
    const next = pools.reduce((a, b) => deficit(b) > deficit(a) ? b : a);
    return { pool: next, seat: next.seats++ };
  });
  const queues = new Map(pools.map((bucket) => [bucket, rotation(bucket)]));
  const result = order.map(({ pool, seat }) => queues.get(pool)![seat]);
  // I vecchi salvataggi possono avere un contatore senza schede individuali.
  while (result.length < slots) {
    const id = `novice-${result.length}`;
    result.push(() => ({ ...NOVICE, id, saber: trainingBlade(NOVICE.uniform, "common", id) }));
  }
  return result;
}
