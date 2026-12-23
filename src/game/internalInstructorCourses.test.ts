import { describe, expect, it } from "vitest";
import { createInitialCollaboratorMastery } from "../content/mastery";
import { getTrainingDefinitions } from "../features/people/trainingOptions";
import { EMPTY_ANNUAL_PLAN, confirmAnnualPlan } from "./annualPlanning";
import { startELearningInstructorCourses } from "./automaticInstructorTraining";
import { getBusyCollaboratorIds } from "./collaboratorManagement";
import { gameReducer } from "./engine";
import { getNextGameTickDelay } from "./gameScheduler";
import { createInitialState } from "./initialState";
import { canStartInternalCourse } from "./internalInstructorCourses";
import { processAutomaticInstructorQualifications as qualify } from "./teacherTrainingFlow";
import { startFormTraining } from "./trainingFlow";
import { getTrainingRate } from "./trainingShares";
import type { Collaborator, FormId, GameState } from "./types";

const now = 1_000;
const f1: FormId[] = ["form-1"];
const both: FormId[] = ["form-1", "form-2"];

function instructor(
  id: string, forms = f1, instructorForms: FormId[] = [], technicianForms: FormId[] = [],
): Collaborator {
  return {
    id, contactId: id, displayName: id, joinedAt: now, forms, instructorForms, technicianForms,
    assignment: "instructor", mastery: createInitialCollaboratorMastery(), rarity: "ultra-rare",
  };
}

function school(collaborators: Collaborator[], level = 0, month = 19): GameState {
  const base = createInitialState(now, "Scuola", false);
  return {
    ...base, contacts: [], collaborators,
    unlocks: { ...base.unlocks, forms: true, collaborators: true },
    upgrades: { ...base.upgrades, "promiscuous-instructor": level },
    school: { ...base.school, activeMembers: 0, euros: 10_000, currentMonth: month, nextFeeAt: now + 60_000 },
  };
}

function waiting(count: number, forms: FormId[] = []) {
  const base = createInitialState(now).contacts[0];
  return Array.from({ length: count }, (_, i) => ({
    ...base, id: "waiting-" + i, status: "enrolled" as const, forms,
  }));
}

const tech = instructor("tech", both, both, both);
const online = { ...instructor("online", f1, f1), eLearningInstructorForms: f1 };
const novice = instructor("novice");
const started = (s: GameState) => s.collaborators.flatMap((p) => p.instructorCourse ? [p.id] : []);

describe("Corsi Istruttori tenuti dai Tecnici", () => {
  it.each([0, 1, 2, 3, 4, 5, 6])("rispetta i posti al livello %i, anche nei giri successivi", (level) => {
    const group = Array.from({ length: 8 }, (_, i) => instructor("aspirante-" + i));
    const s = school([tech, ...group], level);
    const result = qualify(s, now);
    const expected = Math.min(1 + level, 6);
    expect(started(result)).toHaveLength(expected);
    expect(result.school.euros).toBe(10_000 - 93.75 * expected);
    expect(qualify(result, now + 100)).toBe(result);
    for (const p of result.collaborators) {
      if (p.instructorCourse) expect(getTrainingRate(result, p.id, p.instructorCourse)).toBe(1);
    }
  });

  it("riserva il Tecnico più versatile per la Forma senza alternative", () => {
    const specialist = { ...instructor("specialista", both, both, f1), joinedAt: now + 100 };
    const s = school([tech, specialist, novice, instructor("second", both, f1)]);
    s.contacts = waiting(8);
    const result = qualify(s, now);
    expect(result.collaborators[2].instructorCourse?.technicianId).toBe("specialista");
    expect(result.collaborators[3].instructorCourse?.technicianId).toBe("tech");
  });

  it("due classi indipendenti dividono il tempo del docente senza moltiplicare il carico", () => {
    const s = school([instructor("tech", f1, f1, f1), novice, instructor("other")], 1, 21);
    s.contacts = waiting(3);
    const result = gameReducer(s, { type: "TICK", now: now + 250 });
    expect(started(result)).toHaveLength(2);
    expect(result.contacts.filter((p) => p.training?.instructorId === "tech")).toHaveLength(2);
    for (const p of result.collaborators.slice(1)) {
      expect(p.instructorCourse?.trainingDurationMultiplier).toBeCloseTo(1 / 0.6);
    }
    expect(result.contacts[0].training?.trainingDurationMultiplier).toBeCloseTo(1 / 0.4);
  });

  it("un posto occupato resta tale, uno libero accoglie il prossimo collega", () => {
    const first = qualify(school([tech, novice], 1), now);
    const next = qualify({ ...first, collaborators: [...first.collaborators,
      instructor("altro"), instructor("terzo")] }, now + 100);
    expect(started(next)).toHaveLength(2);
    expect(next.collaborators[1].instructorCourse).toBe(first.collaborators[1].instructorCourse);
    expect(next.school.euros).toBe(10_000 - 2 * 93.75);
  });

  it("precedenza alle nuove abilitazioni finché i posti in arrivo non coprono la domanda", () => {
    const s = school([tech, online, novice, instructor("other")], 1);
    s.contacts = waiting(5); // Due docenti con due posti ciascuno, poi sei posti con il nuovo docente.
    const result = qualify(s, now);
    expect(started(result)).toEqual(["online", "novice"]);
    expect(result.school.fundsHistory?.map((row) => row.amount)).toEqual([-93.75, -23.44]);
  });

  it("conta chi sta imparando e si abiliterà, esclude chi studia solo da atleta", () => {
    const incoming = instructor("incoming", []);
    const s = school([tech, online, novice, incoming]);
    s.contacts = waiting(3);
    const course = { formId: "form-1" as const, startedAt: now, completesAt: now + 50_000 };
    for (const track of ["combined-instructor", "athlete"] as const) {
      const current = { ...s, collaborators: [tech, online, novice, {
        ...incoming, training: { ...course, trainingTrack: track },
      }] };
      expect(started(qualify(current, now))).toEqual([track === "athlete" ? "novice" : "online"]);
    }
  });

  it("ricalcola la carenza fra Forme, inclusi i gruppi, e condivide i posti del Tecnico", () => {
    const s = school([tech, novice, instructor("other"), instructor("second", both, f1)], 1);
    // Otto richieste su quattro posti di Forma 1, cinque su due di Forma 2.
    s.contacts = waiting(8);
    s.memberGroups = [{ count: 5, forms: f1, rarity: "common", source: waiting(1)[0].source }];
    // I due aspiranti di Forma 1 hanno esaurito i corsi da allievo per quest'anno.
    s.collaborators = s.collaborators.map((p) => ({ ...p, lastFormTrainingYear: 2, formTrainingYearCount: 1 }));
    const result = qualify(s, now);
    expect(started(result)).toEqual(["novice", "second"]);
    expect(result.school.fundsHistory?.map((row) => row.amount)).toEqual([-93.75, -468.75]);
    expect(qualify(result, now + 100)).toBe(result);
  });

  it("a domanda uguale privilegia la Forma meno coperta anche se più avanzata", () => {
    const s = school([tech, instructor("extra", both, f1), novice, instructor("second", both, f1)]);
    s.collaborators = s.collaborators.map((p) => ({ ...p, lastFormTrainingYear: 2 }));
    expect(started(qualify(s, now))).toEqual(["extra"]);
  });

  it("sceglie per livello di Maestria e poi per Stile", () => {
    const group = ["a", "b", "c"].map((id, i) => ({
      ...instructor(id), mastery: { ...createInitialCollaboratorMastery(), instructor: i ? 600 : 0 },
    }));
    const s = school([tech, ...group]);
    s.contacts = group.map((person, i) => ({
      ...waiting(1)[0], id: person.id, styleBase: [400, 100, 200][i], arenaBase: 100,
    }));
    expect(started(qualify(s, now))).toEqual(["c"]);
  });

  it("prova un corso sostenibile se l'aggiornamento prioritario è troppo caro", () => {
    const s = school([tech, novice, {
      ...instructor("online2", both, both), eLearningInstructorForms: ["form-2"],
    }]);
    s.school.euros = 100;
    const result = qualify(s, now);
    expect(started(result)).toEqual(["novice"]);
    expect(result.school.euros).toBe(6.25);
  });
});

describe("Formazione estiva", () => {
  it.each([19, 20])("nel mese %i il Tecnico segue entrambe le fasi al prezzo interno, prima dell'e-Learning", (month) => {
    const s = school([tech, instructor("x", [])], 0, month);
    s.upgrades["e-learning"] = 1;
    s.contacts = waiting(1);
    expect(getNextGameTickDelay(s, now)).toBe(250);
    const first = gameReducer(s, { type: "TICK", now: now + 250 });
    const trainee = first.collaborators[1];
    expect(trainee.training).toMatchObject({
      trainingTrack: "combined-instructor", trainingPhase: "athlete", formId: "form-1",
      technicianId: tech.id, equipmentUsed: 1, includesInstructorCertification: true,
    });
    expect(trainee.training?.eLearning).toBeUndefined();
    expect(trainee.formTrainingYearCount).toBe(1);
    expect(trainee.lastFormTrainingYear).toBe(2);
    expect(getBusyCollaboratorIds(first)).toContain(tech.id);
    expect(first.contacts[0].training).toBeUndefined();
    expect(first.equipment.availableSwords).toBe(s.equipment.availableSwords - 1);
    expect(first.school.euros).toBe(10_000 - 37.5 - 93.75);
    trainee.training!.examWaived = true;
    const second = gameReducer(first, { type: "TICK", now: trainee.training!.completesAt });
    const person = second.collaborators[1];
    expect(person.forms).toContain("form-1");
    expect(person.training).toMatchObject({ trainingPhase: "instructor", technicianId: tech.id, equipmentUsed: 0 });
    expect(person.instructorCourse).toBeUndefined();
    expect(second.equipment.availableSwords).toBe(s.equipment.availableSwords);
    expect(canStartInternalCourse({ ...second, collaborators: [...second.collaborators, novice] })).toBe(false);
    person.training!.examWaived = true;
    const finished = gameReducer(second, { type: "TICK", now: person.training!.completesAt });
    expect(finished.collaborators[1].instructorForms).toContain("form-1");
    expect(finished.collaborators[1].eLearningInstructorForms).not.toContain("form-1");
    expect(finished.collaborators[1].training).toBeUndefined();
    expect(finished.collaborators[1].formTrainingYearCount).toBe(1);
    expect(finished.school.euros).toBe(first.school.euros);
    expect(getBusyCollaboratorIds(finished)).not.toContain(tech.id);
    expect(canStartInternalCourse({ ...finished, collaborators: [...finished.collaborators, novice] })).toBe(true);
  });

  it("F6 richiede due spade, un posto annuale e la somma delle due tariffe interne", () => {
    const prior: FormId[] = [...both, "course-y", "form-3-long", "form-4-long", "form-5-long"];
    const full: FormId[] = [...prior, "form-6"];
    const student = instructor("a", prior, prior);
    const s = school([instructor("tech", full, full, ["form-6"]), student, instructor("b", prior, prior)], 1, 20);
    s.upgrades["cost-of-service"] = 5;
    s.equipment.totalSwords = s.equipment.availableSwords = 3;
    const cost = 2_250 + 4_218.75;
    const result = qualify(s, now);
    expect(result.collaborators[1].training?.formId).toBe("form-6");
    expect(result.collaborators[2].training).toBeUndefined();
    expect(result.school.euros).toBe(s.school.euros - cost);
    expect(result.equipment.availableSwords).toBe(1);
    expect(qualify(result, now + 1)).toBe(result);
    const blocked = [
      { ...s, equipment: { ...s.equipment, availableSwords: 1 } },
      { ...s, school: { ...s.school, euros: cost - 0.01 } },
      { ...s, automation: { ...s.automation, autoTeachingEnabled: false } },
      { ...s, school: { ...s.school, currentMonth: 21 } },
      { ...s, collaborators: [tech, student] },
      { ...s, collaborators: [s.collaborators[0], { ...student, lastFormTrainingYear: 2, formTrainingYearCount: 1 }] },
      { ...s, collaboratorManagement: { ...s.collaboratorManagement, automaticPendingMoves: { tech: "events" as const } } },
    ];
    for (const state of blocked) {
      expect(canStartInternalCourse(state)).toBe(false);
      expect(qualify(state, now)).toBe(state);
    }
  });

  it("condivide i posti fra attestati e percorsi completi e rispetta la carenza prima di aggiornare", () => {
    const learner = instructor("learner", []);
    const s = school([tech, online, novice, learner], 1);
    s.contacts = waiting(7);
    const first = qualify(s, now);
    expect(first.collaborators[2].instructorCourse?.technicianId).toBe(tech.id);
    expect(first.collaborators[3].training?.technicianId).toBe(tech.id);
    expect(first.collaborators[1].instructorCourse).toBeUndefined();
    expect(qualify(first, now + 1)).toBe(first);
  });

  it("evita di pagare anche un aggiornamento quando la SIS sta già qualificando il collega", () => {
    const s = school([instructor("tech", f1, f1, f1), {
      ...online, technicianCourseReservation: { formId: "form-1", eligibleMonth: 19, bookedAt: now - 1 },
    }]);
    s.upgrades["sis-accreditation"] = 1;
    expect(getNextGameTickDelay(s, now)).toBe(250);
    const result = gameReducer(s, { type: "TICK", now: now + 250 });
    expect(result.collaborators[1].technicianCourse?.formId).toBe("form-1");
    expect(result.school.euros).toBe(s.school.euros);
    expect(qualify(result, now + 500)).toBe(result);
  });

  it.each([19, 20])("nel mese %i avvia subito i corsi interni e tiene ferme le lezioni ordinarie", (month) => {
    const s = school([tech, novice], 0, month);
    s.contacts = waiting(1);
    const delay = getNextGameTickDelay(s, now);
    expect(delay).toBe(250);
    const result = gameReducer(s, { type: "TICK", now: now + delay });
    const course = result.collaborators[1].instructorCourse!;
    expect(course.technicianId).toBe(tech.id);
    expect(course.completesAt - course.startedAt).toBe(30_000);
    expect(result.contacts[0].training).toBeUndefined();
    expect(getNextGameTickDelay(result, now + delay)).toBe(30_000);
    expect(getNextGameTickDelay({ ...s, school: { ...s.school, euros: 10 } }, now)).toBe(60_000);
  });

  it("dopo la Pianificazione di luglio applica i posti disponibili senza aspettare agosto", () => {
    const s = school([tech, novice], 0, 18);
    s.network = { ...s.network, schoolCount: 1 };
    s.automation.autoTeachingEnabled = false;
    s.school.nextFeeAt = now + 1_000;
    const july = gameReducer(s, { type: "TICK", now: s.school.nextFeeAt });
    expect(july.annual?.planningOpen).toBe(true);
    const planned = confirmAnnualPlan(july, EMPTY_ANNUAL_PLAN, s.school.nextFeeAt);
    const ready = { ...planned, automation: { ...planned.automation, autoTeachingEnabled: true } };
    expect(ready.school.currentMonth).toBe(19);
    const delay = getNextGameTickDelay(ready, s.school.nextFeeAt);
    expect(delay).toBe(250);
    const result = gameReducer(ready, { type: "TICK", now: s.school.nextFeeAt + delay });
    expect(started(result)).toEqual(["novice"]);
  });

  it.each([false, true])("Impara e abilita paga una sola abilitazione, e-Learning %s", (elearning) => {
    const s = school([tech, instructor("x", [])]);
    s.upgrades["e-learning"] = Number(elearning);
    // Simula un percorso già avviato prima che il Tecnico sia disponibile.
    const first = elearning ? startELearningInstructorCourses(s, now + 250) :
      startFormTraining(s, "x", "form-1", now);
    const lesson = first.collaborators[1].training!;
    lesson.examWaived = true;
    const second = gameReducer(first, { type: "TICK", now: lesson.completesAt });
    const person = second.collaborators[1];
    expect(person.training?.trainingPhase).toBe("instructor");
    expect(person.instructorCourse).toBeUndefined();
    expect(getTrainingDefinitions(second, person, person).qualification).toEqual([]);
    expect(startFormTraining(second, "x", "form-1", lesson.completesAt)).toBe(second);
    expect(second.school.euros).toBe(9_825);
    person.training!.examWaived = true;
    const finished = gameReducer(second, { type: "TICK", now: person.training!.completesAt });
    expect(finished.collaborators[1].instructorForms).toContain("form-1");
    expect(finished.school.euros).toBe(elearning ? 9_801.56 : 9_825);
    expect(Boolean(finished.collaborators[1].instructorCourse?.refresher)).toBe(elearning);
  });
});
