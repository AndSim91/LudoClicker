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

function sameCourse(a: Student, b: Student) {
  return a.forms === b.forms && a.training?.formId === b.training?.formId &&
    a.formBranchPreferences === b.formBranchPreferences;
}

// La rubrica cambia anche per messaggi e appuntamenti. Solo gli iscritti
// contribuiscono alle file, nello stesso ordine in cui compaiono qui.
export function sameGymContacts(a: readonly Enrolment[], b: readonly Enrolment[]) {
  if (a === b) return true;
  let j = 0;
  for (const member of a) {
    if (member.status !== "enrolled") continue;
    while (j < b.length && b[j].status !== "enrolled") j++;
    const next = b[j++];
    if (member === next) continue;
    if (!next || member.id !== next.id || member.rarity !== next.rarity ||
      member.secretLegendaryId !== next.secretLegendaryId || member.specialProfileId !== next.specialProfileId ||
      member.gender !== next.gender || member.firstName !== next.firstName || member.favorite !== next.favorite ||
      member.appearance !== next.appearance || !sameCourse(member, next)) return false;
  }
  for (; j < b.length; j++) if (b[j].status === "enrolled") return false;
  return true;
}

// La maestria avanza a ogni tick, ma solo il percorso tecnico modifica il profilo in palestra.
export function sameGymCollaborators(a: readonly GymCollaborator[], b: readonly GymCollaborator[]) {
  return a === b || (a.length === b.length && a.every((student, i) => {
    const next = b[i];
    return student === next || (student.contactId === next.contactId && sameCourse(student, next));
  }));
}

export function sameGymPair(a: GymPair, b: GymPair) {
  return a === b || a.every((fighter, i) => {
    const next = b[i];
    if (fighter === next) return true;
    if (fighter.id !== next.id || !sameSpectatorLook(fighter, next) || fighter.saber !== next.saber ||
      fighter.hilt !== next.hilt || fighter.branch !== next.branch || fighter.form !== next.form) return false;
    const forms = fighter.repertoire, other = next.repertoire;
    return forms === other || (!!forms && !!other && forms.length === other.length &&
      forms.every((form, j) => form === other[j]));
  });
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

// Per ogni rarità i centri degli intervalli sono già in ordine. Scorriamo
// l'elenco una volta per rarità, senza ripartire dal primo iscritto a ogni posto.
function reserveOpening({ seats, entries, counts }: Pool) {
  const picks = getGymSaberRarities(counts, seats);
  const slots = new Map<GymRarity, number[]>();
  picks.forEach((rarity, index) => {
    const row = slots.get(rarity);
    if (row) row.push(index);
    else slots.set(rarity, [index]);
  });
  const first = new Array<{ entry: Entry; offset: number }>(seats);
  for (const [rarity, row] of slots) {
    let end = 0, i = 0;
    for (const entry of entries) {
      if (entry.rarity !== rarity) continue;
      end += entry.count;
      while (i < row.length && Math.floor((i + .5) * counts[rarity]! / row.length) < end) {
        // Riserviamo gli ultimi del gruppo, lasciando intatte le file dei ricambi.
        entry.count--;
        first[row[i++]] = { entry, offset: entry.count };
      }
      if (i === row.length) break;
    }
  }
  return first;
}

// Ogni posto ha una fila disgiunta. I profili vengono costruiti solo quando servono.
function rotation(bucket: Pool, owned?: readonly string[]): GymSeat[] {
  const { seats, entries, count } = bucket;
  if (!seats) return [];
  const first = reserveOpening(bucket);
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
