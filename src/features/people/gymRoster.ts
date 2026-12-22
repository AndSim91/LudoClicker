import { getGymSaberRarities, type GymRarity, type GymRarityCounts } from "../../content/gymStages";
import type { Collaborator, Contact, MemberGroup } from "../../game/types";
import { memberProfile, type Member } from "./memberProfile";
import type { AthleteProfile } from "./athleteMotion";
import { athleteRank } from "./athleteUniform";

export interface GymAthlete extends AthleteProfile {
  id: string;
  saber: string;
}
export type GymSeat = (turn: number) => GymAthlete;
export type GymPair = [GymAthlete, GymAthlete];

export function sameSpectatorLook(a: AthleteProfile, b: AthleteProfile) {
  return a.uniform === b.uniform && a.gender === b.gender && a.hair === b.hair;
}

type Student = Pick<Contact, "forms" | "training" | "formBranchPreferences">;
type GymCollaborator = Student & Pick<Collaborator, "contactId">;
type Enrolment = Member & Pick<Contact, "status"> & Student;
type Rank = ReturnType<typeof athleteRank>;

// La maestria avanza a ogni tick, ma solo il percorso tecnico modifica il profilo in palestra.
export function sameGymCollaborators(a: readonly GymCollaborator[], b: readonly GymCollaborator[]) {
  return a === b || (a.length === b.length && a.every((student, i) => {
    const next = b[i];
    return student === next || (student.contactId === next.contactId && student.forms === next.forms &&
      student.training?.formId === next.training?.formId && student.formBranchPreferences === next.formBranchPreferences);
  }));
}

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

function athlete(entry: Entry, offset: number, owned?: readonly string[]): GymAthlete {
  const member = entry.contact ?? {
    id: `${entry.id}-${offset}`,
    rarity: entry.rarity === "secret-legendary" ? "legendary" : entry.rarity,
  };
  return memberProfile(member, entry.student, "practice", owned);
}

// Ogni posto ha una fila disgiunta. Il primo giro dà visibilità alle rarità
// presenti nel grado. Poi entrano gli altri iscritti, senza espandere i gruppi.
function rotation({ seats, entries, counts, count }: Pool, owned?: readonly string[]): GymSeat[] {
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
    // Riserva subito l'identità, ma costruisci il profilo solo se il posto
    // viene mostrato. Il pubblico mantiene i suoi profili fra due ricambi.
    entry.count--;
    return { entry, offset: entry.count };
  });
  return first.map(({ entry: firstEntry, offset }, slot) => {
    let person: GymAthlete | undefined;
    const initial = () => person ??= athlete(firstEntry, offset, owned);
    const size = 1 + Math.floor((count - 1 - slot) / seats);
    return (turn) => {
      const round = turn % size;
      if (round === 0) return initial();
      let index = slot + seats * (round - 1);
      for (const entry of entries) {
        if (index < entry.count) return athlete(entry, index, owned);
        index -= entry.count;
      }
      return initial();
    };
  });
}

// Ad ogni posto (prima chi combatte, poi chi aspetta) scegli il grado più
// sotto la propria quota. Le due file rispecchiano così la stessa scuola.
export function gymRoster(
  contacts: readonly Enrolment[],
  collaborators: readonly GymCollaborator[],
  groups: readonly MemberGroup[],
  slots: number,
  owned?: readonly string[],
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
  const queues = new Map(pools.map((bucket) => [bucket, rotation(bucket, owned)]));
  const result = order.map(({ pool, seat }) => queues.get(pool)![seat]);
  // I vecchi salvataggi possono avere un contatore senza schede individuali.
  while (result.length < slots) {
    const id = `novice-${result.length}`;
    const novice = memberProfile({ id, rarity: "common" }, { forms: [] }, "practice", owned);
    result.push(() => novice);
  }
  return result;
}
