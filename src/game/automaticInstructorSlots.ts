import { hasTeachingQualification } from "../content/forms";
import { compareInstructorSlots } from "./selectors";
import type { Collaborator, FormId } from "./types";

/**
 * Durante l'assegnazione automatica il carico può solo aumentare. Ogni posto
 * viene ordinato con il carico che avrà l'istruttore prima di occuparlo.
 * La stessa graduatoria serve tutte le Forme e il Corso Agonisti.
 */
export function createAutomaticInstructorSlots(
  collaborators: readonly Collaborator[],
  pendingReleaseIds: ReadonlySet<string>,
  loads: ReadonlyMap<string, number>,
  capacity: number,
  courseXUnlocked: boolean,
) {
  const slots: { instructor: Collaborator; load: number }[] = [];
  const qualified = new Map<FormId, Collaborator[]>();
  for (const instructor of collaborators) {
    if (instructor.assignment !== "instructor" || pendingReleaseIds.has(instructor.id)) continue;
    for (let load = loads.get(instructor.id) ?? 0; load < capacity; load++) {
      slots.push({ instructor, load });
    }
    // Anche un istruttore pieno conta quando si verifica l'accesso agli Agonisti.
    for (const formId of instructor.instructorForms) {
      if (!hasTeachingQualification(instructor, formId)) continue;
      const teachers = qualified.get(formId);
      if (teachers) teachers.push(instructor);
      else qualified.set(formId, [instructor]);
    }
  }
  const firstFree = new Map<FormId | undefined, number>();
  const pick = (formId: FormId | undefined, studentId: string) => {
    if (formId !== undefined && !qualified.has(formId)) return undefined;
    if (!firstFree.size) {
      slots.sort((left, right) => compareInstructorSlots(
        left.instructor, right.instructor, left.load, right.load, courseXUnlocked,
      ));
    }
    // Salta definitivamente solo i posti occupati o senza abilitazione.
    // Un istruttore escluso perché è l'allievo resta valido per il successivo.
    let first = firstFree.get(formId) ?? 0;
    for (let index = first; index < slots.length; index++) {
      const { instructor, load } = slots[index];
      if ((loads.get(instructor.id) ?? 0) > load ||
        (formId !== undefined && !hasTeachingQualification(instructor, formId))) {
        if (index === first) first++;
        continue;
      }
      if (instructor.id === studentId) continue;
      firstFree.set(formId, first);
      return instructor;
    }
    firstFree.set(formId, first);
    return undefined;
  };
  return {
    freePlaces: slots.length,
    pick,
    hasQualified: (formId: FormId, studentId: string) =>
      qualified.get(formId)?.some((instructor) => instructor.id !== studentId) ?? false,
  };
}
