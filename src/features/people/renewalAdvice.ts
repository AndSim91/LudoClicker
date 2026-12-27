import {
  canTrainForm, getAgonistCourseRequiredSwords, getFormDefinition, getStudentFormCost,
  hasOwnInstructorCourse, hasPendingInstructorQualification, hasTeachingQualification,
  needsCourseXRecovery, type FormDefinition, type FormStudent,
} from "../../content/forms";
import { getAthleteImmunityStatus, getYearlyRiskReduction } from "../../game/athleteImmunity";
import { isAgonistCourseUnlocked, isTechnicalArenaUnlocked } from "../../content/upgrades";
import { getCalendarMonth } from "../../game/calendar";
import { getInstructorPendingReleaseIds } from "../../game/collaboratorManagement";
import { isDebtBlocked } from "../../game/debt";
import { getAvailableSwords, getEffectiveDamagedSwords } from "../../game/equipment";
import { getAutomaticFormCandidates } from "../../game/formProgression";
import { getMemberAnnualDepartureChance } from "../../game/formulas";
import { getGroupMemberProfile } from "../../game/memberGroups";
import { MEMBER_FAVORITE_LIMIT } from "../../game/memberPreferences";
import { selectBusyInstructorIds } from "../../game/selectors";
import { getAgonistCourseCost } from "../../game/trainingFlow";
import type { Contact, FormId, GameState } from "../../game/types";
import { formatCurrency } from "../../shared/formatters";
import type { MemberSortContext } from "./memberSorting";
import { getPermanenceLevel, type MemberPresentation } from "./peoplePresentation";

type LessonNeed = {
  status: "started" | "waiting" | "available";
  options: FormDefinition[];
  swords: number;
  count: number;
};

// La disponibilità di denaro, spade e docenti cambia più spesso dei percorsi.
// Raggruppa i percorsi equivalenti prima di controllare le risorse della scuola.
export function collectRenewalNeeds(
  members: Contact[], groups: GameState["memberGroups"], context: MemberSortContext,
  presentation: (member: Contact) => MemberPresentation,
) {
  const needs = new Map<string, LessonNeed>();
  const byStudent = new Map<string, LessonNeed>();
  function add(student: FormStudent & { lastAgonistCourseYear?: number }, count: number, id?: string) {
    const waiting = student.training?.status === "waitingForEquipment";
    const started = student.lastFormTrainingYear === context.currentTrainingYear ||
      student.lastAgonistCourseYear === context.currentTrainingYear || (student.training && !waiting);
    const status = waiting ? "waiting" : started ? "started" : "available";
    const { courseXUnlocked, unrestrictedFormBranches } = context;
    const options: FormDefinition[] = [];
    if (status === "available") {
      for (const form of getAutomaticFormCandidates(student, courseXUnlocked, unrestrictedFormBranches)) {
        const definition = getFormDefinition(form);
        if (definition && canTrainForm(student, definition, context.currentTrainingYear,
          unrestrictedFormBranches ? 3 : undefined, !unrestrictedFormBranches,
          context.annualTrainingLimit, courseXUnlocked)) options.push(definition);
      }
    }
    const swords = waiting ? student.training?.equipmentUsed ?? 1
      : courseXUnlocked && needsCourseXRecovery(student.forms) ? 0 : getAgonistCourseRequiredSwords(student.forms);
    const key = [status, swords, ...options.map(form => form.id)].join("|");
    const need = needs.get(key) ?? { status, options, swords, count: 0 };
    need.count += count;
    needs.set(key, need);
    if (id) byStudent.set(id, need);
  }
  for (const contact of members) {
    if (presentation(contact).permanence.level >= 3) add(contact, 1, contact.id);
  }
  for (const group of groups ?? []) {
    const profile = getGroupMemberProfile(group, context.immunityContext.currentMonth);
    const immunity = getAthleteImmunityStatus(context.immunityContext, profile);
    if (immunity.annualRollout) continue;
    const chance = getMemberAnnualDepartureChance(profile.forms, profile.rarity,
      getYearlyRiskReduction(immunity, context.renewalProtection?.combined));
    if (getPermanenceLevel(chance) >= 3) add(profile, group.count);
  }
  return { needs, byStudent };
}

type Advice = { reason: string; message: string; priority?: boolean };

export function renewalAdvice(state: GameState, targets: ReturnType<typeof collectRenewalNeeds>, favorites: number,
  automatic = state.automation.autoTeachingEnabled) {
  const pending = getInstructorPendingReleaseIds(state);
  const busy = selectBusyInstructorIds(state);
  const qualified = new Set<FormId>();
  const qualifying = new Set<FormId>();
  const free = new Set<FormId>();
  let assigned = false;
  let freeInstructor = false;
  for (const person of state.collaborators) {
    if (person.assignment !== "instructor") continue;
    assigned = true;
    if (pending.has(person.id)) continue;
    const available = !busy.has(person.id);
    if (available) freeInstructor = true;
    for (const course of [person.training, person.instructorCourse]) {
      if (course && hasOwnInstructorCourse(course.formId) && hasPendingInstructorQualification(person, course.formId)) {
        qualifying.add(course.formId);
      }
    }
    for (const form of person.instructorForms) {
      if (!hasTeachingQualification(person, form)) continue;
      qualified.add(form);
      if (available) free.add(form);
    }
  }
  const month = getCalendarMonth(state.school.currentMonth);
  const availableSwords = getAvailableSwords(state.equipment);
  const funds = state.school.euros;
  function swords(required: number): Advice {
    const action = state.equipment.totalSwords < required ? "Aumenta la scorta di spade."
      : getEffectiveDamagedSwords(state.equipment) > 0 ? "Ripara le spade rotte." : "Attendi che si liberino.";
    const missing = required - availableSwords;
    const need = missing === 1 ? "Manca una spada libera." : `Mancano ${missing} spade libere.`;
    return { reason: "In attesa di spade", message: `${need} ${action}` };
  }
  function explain({ status, options, swords: required }: LessonNeed): Advice {
    if (status === "started") return { reason: "Corso già avviato",
      message: "Per ridurre ancora il rischio, controlla i bonus della Chat di Gruppo e del Network." };
    if (status === "waiting" && availableSwords < required) return swords(required);
    if (isDebtBlocked(state)) return { reason: "Debito scaduto", message: "Salda il debito per riaprire i corsi a pagamento." };
    if (status === "waiting") return { reason: "Corso prenotato", message: "Corso in attesa. Verifica i fondi prima dell’avvio." };
    if (assigned && !automatic) return { reason: "Insegnamento in pausa",
      message: "Riattiva l’insegnamento automatico per far partire nuovi corsi." };

    const covered = options.filter(form => qualified.has(form.id));
    const arena = !covered.length && required > 0 && isTechnicalArenaUnlocked(state.upgrades) &&
      (!options.length || (month >= 4 && month <= 6));
    if (!arena && !options.length) return { reason: "Percorso completato",
      message: "Per continuare la formazione, sblocca Arena Tecnica." };
    if (assigned && !arena && !covered.length) {
      const next = options.find(form => qualifying.has(form.id));
      if (next) return { reason: "Abilitazione in corso",
        message: `Un istruttore si sta abilitando a ${next.longName}. Attendi la fine del corso.` };
      const first = options[0];
      return { reason: "Abilitazione mancante", message: first.id === "course-x"
        ? "Per insegnare il Corso X serve un istruttore abilitato a Forma 1 e Forma 2."
        : `Nessuno insegna ${first.longName}. Abilita un istruttore per questa Forma.` };
    }
    if (arena && !assigned) return { reason: "Manca un istruttore", message: "Assegna un collaboratore agli Istruttori." };
    const price = (form: FormDefinition) => assigned ? getStudentFormCost(form.cost) : form.cost;
    const form = assigned ? covered.find(f => free.has(f.id) && price(f) <= funds) ??
      covered.find(f => free.has(f.id)) ?? covered[0] : options[0];
    const title = arena ? (isAgonistCourseUnlocked(state.upgrades) ? "Corso Agonisti" : "Arena Tecnica") : form.longName;
    const cost = arena ? getAgonistCourseCost(state) : price(form);
    const needed = arena ? required : form.requiredSwords;
    if (funds < cost) return { reason: "Fondi insufficienti",
      message: `Per ${title} mancano ${formatCurrency(cost - funds)}. Attendi le prossime quote.` };
    if (availableSwords < needed) return swords(needed);
    if (!assigned) return { reason: "Avvio manuale",
      message: `Avvia ${title} da questa scheda per ${formatCurrency(cost)} o assegna un istruttore abilitato.` };
    if (arena ? !freeInstructor : !free.has(form.id)) return { reason: "In attesa di un posto",
      message: `${title} al completo. Attendi o assegna un altro istruttore abilitato.`, priority: true };
    return { reason: "In coda", message: `${title} può partire in automatico per ${formatCurrency(cost)}.`, priority: true };
  }

  const counts = new Map<string, number>();
  const advice = new Map<LessonNeed, Advice>();
  let total = 0;
  for (const need of targets.needs.values()) {
    const item = explain(need);
    advice.set(need, item);
    counts.set(item.reason, (counts.get(item.reason) ?? 0) + need.count);
    total += need.count;
  }
  function forMember(contact: Contact) {
    const need = targets.byStudent.get(contact.id);
    const item = need && advice.get(need);
    if (!item?.priority) return item?.message;
    if (contact.favorite) return item.message + " La stella gli dà già la precedenza.";
    return favorites < MEMBER_FAVORITE_LIMIT
      ? item.message + " Usa la stella per dargli precedenza." : item.message;
  }
  return { counts, total, forMember };
}
