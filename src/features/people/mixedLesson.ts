import { NUMERIC_FORM_BY_ID } from "../../game/athleteStats";
import type { FormId, GameState } from "../../game/types";
import { athleteProfile } from "./athleteMotion";
import type { InstructorTeachingEntry } from "./instructorGroupPresentation";
import { lessonRoster, type LessonProfile } from "./lessonRoster";
import { memberProfile, type Member, type Student } from "./memberProfile";

export type LessonSchool = Pick<GameState, "contacts" | "collaborators" | "memberGroups" | "appearancePurchases"> & {
  entries: readonly InstructorTeachingEntry[];
};

// X e Y non hanno una sequenza numerica propria. A parità di Forma
// conserviamo il primo ramo nell'ordine delle abilitazioni della scuola.
export function highestLesson(forms: readonly FormId[]) {
  let best: FormId = "form-1";
  for (const id of forms) {
    if ((NUMERIC_FORM_BY_ID[id] ?? 0) > NUMERIC_FORM_BY_ID[best]!) best = id;
  }
  return best;
}

export function demonstration(form: FormId) {
  return athleteProfile([], "instructor", form);
}

// Si campiona solo all'apertura e al ricambio. Le schede complete servono
// per pochi candidati, anche nelle scuole con migliaia di iscritti.
export function sampleLesson(school: LessonSchool, count: number, current: readonly LessonProfile[] = [], turn = 0) {
  const { contacts, collaborators, memberGroups, entries, appearancePurchases } = school;
  const seen = new Set(current.map(p => p.id));
  const candidates: LessonProfile[] = [];
  for (const pupil of lessonRoster(entries, contacts, collaborators, 8, appearancePurchases)) {
    if (seen.has(pupil.id)) continue;
    seen.add(pupil.id);
    candidates.push(pupil);
  }
  const staff = new Map(collaborators.map(c => [c.contactId, c]));
  const paths = new Set<FormId>();
  function offer(member: Member, student: Student) {
    if (seen.has(member.id)) return;
    const path = highestLesson(student.forms);
    if (paths.has(path) && candidates.length >= count) return;
    paths.add(path);
    seen.add(member.id);
    const rarity = member.secretLegendaryId ? "secret-legendary" : member.rarity;
    candidates.push({ ...memberProfile(member, student, "practice", appearancePurchases), rarity });
  }
  for (let i = 0; i < contacts.length; i++) {
    const member = contacts[(i + turn * 17) % contacts.length];
    if (member.status === "enrolled") offer(member, staff.get(member.id) ?? member);
  }
  memberGroups?.forEach((group, i) => {
    // Non espandere l'archivio. Anche a classe piena bastano i posti
    // occupati più quelli da riempire per trovare un'identità libera.
    for (let j = 0; j < Math.min(group.count, current.length + count); j++) {
      offer({ id: `group-${i}-${(turn + j) % group.count}`, rarity: group.rarity }, group);
    }
  });
  return candidates;
}

// Una Forma e un'arma ancora assenti hanno precedenza. A parità di
// varietà partiamo dagli allievi che stanno davvero seguendo un corso.
export function fillLesson(candidates: LessonProfile[], count: number, keep: readonly LessonProfile[]) {
  const levels = new Set(keep.map(p => p.form));
  const weapons = new Set(keep.map(p => p.branch ?? "Spada Lunga"));
  const picked: LessonProfile[] = [];
  const score = (p: LessonProfile) => Number(!levels.has(p.form)) + Number(!weapons.has(p.branch ?? "Spada Lunga"));
  while (picked.length < count && candidates.length) {
    const best = candidates.reduce((a, b) => score(b) > score(a) ? b : a);
    candidates.splice(candidates.indexOf(best), 1);
    picked.push(best);
    levels.add(best.form);
    weapons.add(best.branch ?? "Spada Lunga");
  }
  return picked;
}
