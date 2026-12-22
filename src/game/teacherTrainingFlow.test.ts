import { describe, expect, it } from "vitest";
import {
  getCollaboratorProductivity,
  getInstructorFormCost,
  getInstructorFormDuration,
  getInstructorQualificationCost,
  getInstructorQualificationDuration,
  getInternalInstructorQualificationCost,
  getStudentFormCost,
  getTechnicianCourseCost,
  getTechnicianCourseDuration,
} from "../content/forms";
import { recruitCollaborator } from "./collaboratorFlow";
import { gameReducer } from "./engine";
import { createInitialState } from "./initialState";
import { addMessage } from "./stateUpdates";
import {
  bookTechnicianCourse,
  getTrainingDurationMultiplier,
  processAutomaticInstructorQualifications,
  processPriorityInstructorQualifications,
  processTechnicianCourseReservations,
} from "./teacherTrainingFlow";
import { resolveFormTraining, startFormTraining } from "./trainingFlow";
import type { Collaborator, FormId, GameState } from "./types";

function instructor(
  state: GameState,
  id: string,
  joinedAt: number,
  forms: FormId[],
  instructorForms: FormId[],
  technicianForms: FormId[] = [],
): Collaborator {
  return {
    id,
    contactId: `${id}-contact`,
    displayName: id,
    joinedAt,
    forms,
    instructorForms,
    technicianForms,
    formBranchPreferences: [],
    assignment: "instructor",
    mastery: { writing: 0, events: 0, equipment: 0, instructor: 0 },
    rarity: state.collaborators[0]?.rarity ?? "ultra-rare",
  };
}

describe("Tecnici e Corsi Istruttori interni", () => {
  it("keeps every automatic teaching path paused, including queued SIS courses", () => {
    const initial = createInitialState(1_000, "", false);
    const technician = {
      ...instructor(
        initial,
        "paused-technician",
        1_000,
        ["form-1"],
        ["form-1"],
        ["form-1"],
      ),
      technicianCourseReservation: {
        formId: "form-1" as const,
        bookedAt: 1_500,
        eligibleMonth: 9,
      },
    };
    const trainee = instructor(initial, "paused-trainee", 2_000, ["form-1"], []);
    const student = {
      ...initial.contacts[0],
      status: "enrolled" as const,
      forms: [] as FormId[],
      training: undefined,
    };
    const state: GameState = {
      ...initial,
      contacts: [student],
      school: { ...initial.school, currentMonth: 9, activeMembers: 1, euros: 10_000 },
      collaborators: [technician, trainee],
      unlocks: { ...initial.unlocks, collaborators: true, forms: true },
      upgrades: { ...initial.upgrades, "sis-accreditation": 1 },
      automation: { ...initial.automation, autoTeachingEnabled: false },
    };

    const processed = gameReducer(state, { type: "TICK", now: 2_000 });

    expect(processed.contacts[0].training).toBeUndefined();
    expect(processed.collaborators[0].training).toBeUndefined();
    expect(processed.collaborators[0].technicianCourseReservation).toEqual(
      technician.technicianCourseReservation,
    );
    expect(processed.collaborators[1].training).toBeUndefined();
  });

  it("uses the agreed cost and duration percentages", () => {
    expect(getInstructorQualificationCost(100)).toBe(250);
    expect(getInstructorFormCost(100)).toBe(350);
    expect(getInternalInstructorQualificationCost(100)).toBe(187.5);
    expect(getTechnicianCourseCost(100)).toBe(1_000);
    expect(getInstructorQualificationDuration(20_000)).toBe(60_000);
    expect(getInstructorFormDuration(20_000)).toBe(80_000);
    expect(getTechnicianCourseDuration(20_000)).toBe(100_000);
  });

  it("charges a SIS booking immediately and starts it in the next July", () => {
    const initial = createInitialState(1_000, "", false);
    const candidate = instructor(
      initial,
      "sis-candidate",
      1_000,
      ["form-1"],
      ["form-1"],
    );
    const lockedSeptember = {
      ...initial,
      school: { ...initial.school, currentMonth: 9, euros: 1_000 },
      collaborators: [candidate],
    };
    expect(
      bookTechnicianCourse(lockedSeptember, candidate.id, "form-1", 2_000),
    ).toBe(lockedSeptember);

    const september = {
      ...lockedSeptember,
      upgrades: { ...initial.upgrades, "sis-accreditation": 1 },
    };

    const booked = bookTechnicianCourse(september, candidate.id, "form-1", 2_000);

    expect(booked.school.euros).toBe(
      1_000 - getTechnicianCourseCost(50),
    );
    expect(booked.collaborators[0].training).toBeUndefined();
    expect(booked.collaborators[0].technicianCourseReservation).toEqual({
      formId: "form-1",
      bookedAt: 2_000,
      eligibleMonth: 19,
    });

    const july = processTechnicianCourseReservations({
      ...booked,
      school: { ...booked.school, currentMonth: 19 },
    }, 3_000);
    const expectedBaseDuration = getTechnicianCourseDuration(20_000) /
      getCollaboratorProductivity(candidate, "instructor");

    expect(july.collaborators[0].technicianCourseReservation).toBeUndefined();
    expect(july.collaborators[0].technicianCourse).toMatchObject({
      formId: "form-1",
      trainingTrack: "technician",
      trainingPhase: "technician",
      trainingBaseDurationMs: expectedBaseDuration,
    });
    expect(july.collaborators[0].technicianCourse?.completesAt).toBe(
      3_000 + Math.round(expectedBaseDuration / 2),
    );
    expect(july.collaborators[0].formTrainingYearCount).toBeUndefined();
  });

  it("applies Il costo del Servizio only to Instructor and Technician qualifications", () => {
    const initial = createInitialState(1_000, "", false);
    const candidate = instructor(
      initial,
      "discount-candidate",
      1_000,
      ["form-1"],
      ["form-1"],
    );
    const qualifyingState: GameState = {
      ...initial,
      school: { ...initial.school, currentMonth: 9, euros: 1_000 },
      collaborators: [candidate],
      upgrades: {
        ...initial.upgrades,
        "sis-accreditation": 1,
        "cost-of-service": 5,
      },
    };

    const booked = bookTechnicianCourse(
      qualifyingState,
      candidate.id,
      "form-1",
      2_000,
    );
    expect(booked.school.euros).toBe(
      1_000 - getTechnicianCourseCost(50) * 0.75,
    );

    const athlete = {
      ...initial.contacts[0],
      status: "enrolled" as const,
      forms: [] as FormId[],
    };
    const athleteState: GameState = {
      ...qualifyingState,
      contacts: [athlete],
      school: { ...qualifyingState.school, euros: 100 },
      unlocks: { ...initial.unlocks, forms: true },
    };
    const training = startFormTraining(athleteState, athlete.id, "form-1", 2_000);
    expect(training.school.euros).toBe(100 - getStudentFormCost(50));
  });

  it("accelerates SIS Technician courses by 10%, 20% and 30% after accreditation", () => {
    const initial = createInitialState(1_000, "", false);
    const reserved = {
      ...instructor(initial, "sis-speed", 1_000, ["form-1"], ["form-1"]),
      technicianCourseReservation: {
        formId: "form-1" as const,
        bookedAt: 1_500,
        eligibleMonth: 9,
      },
    };
    const stateAtLevel = (level: number): GameState => ({
      ...initial,
      school: { ...initial.school, currentMonth: 9 },
      collaborators: [reserved],
      upgrades: { ...initial.upgrades, "sis-accreditation": level },
    });

    const multipliers = [1, 2, 3, 4].map((level) =>
      processTechnicianCourseReservations(stateAtLevel(level), 2_000)
        .collaborators[0].technicianCourse?.trainingDurationMultiplier
    );
    expect(multipliers).toEqual([
      1,
      1 / 1.1,
      1 / 1.2,
      1 / 1.3,
    ]);
  });

  it("starts a paid July booking alongside the course as allievo (13/10/2026)", () => {
    const initial = createInitialState(1_000, "", false);
    const candidate = {
      ...instructor(initial, "busy-candidate", 1_000, ["form-1"], ["form-1"]),
      training: {
        formId: "form-1" as const,
        startedAt: 1_000,
        completesAt: 50_000,
        trainingTrack: "athlete" as const,
        trainingPhase: "athlete" as const,
      },
    };
    const july = {
      ...initial,
      school: { ...initial.school, currentMonth: 7, euros: 1_000 },
      collaborators: [candidate],
      upgrades: { ...initial.upgrades, "sis-accreditation": 1 },
    };

    const booked = bookTechnicianCourse(july, candidate.id, "form-1", 2_000);
    expect(booked.collaborators[0].technicianCourseReservation).toBeUndefined();
    expect(booked.collaborators[0].training?.trainingTrack).toBe("athlete");
    expect(booked.collaborators[0].technicianCourse?.trainingTrack).toBe("technician");
  });

  it("starts an eligible SIS booking before assigning a new automatic Form", () => {
    const initial = createInitialState(1_000, "", false);
    const sisCandidate = {
      ...instructor(initial, "sis-priority-candidate", 1_000, ["form-1"], ["form-1"]),
      technicianCourseReservation: {
        formId: "form-1" as const,
        bookedAt: 1_500,
        eligibleMonth: 9,
      },
    };
    const formTeacher = {
      ...instructor(
        initial,
        "form-teacher",
        2_000,
        ["form-1", "form-2"],
        ["form-1", "form-2"],
      ),
      lastFormTrainingYear: 1,
      formTrainingYearCount: 1,
    };
    const ready: GameState = {
      ...initial,
      contacts: [],
      school: { ...initial.school, currentMonth: 9, euros: 10_000 },
      collaborators: [sisCandidate, formTeacher],
      unlocks: { ...initial.unlocks, forms: true, collaborators: true },
      upgrades: { ...initial.upgrades, "sis-accreditation": 1 },
    };

    const processed = gameReducer(ready, { type: "TICK", now: 2_000 });
    const processedCandidate = processed.collaborators.find(
      (collaborator) => collaborator.id === sisCandidate.id,
    );

    expect(processedCandidate?.technicianCourseReservation).toBeUndefined();
    expect(processedCandidate?.technicianCourse).toMatchObject({
      formId: "form-1",
      trainingTrack: "technician",
      trainingPhase: "technician",
    });
  });

  it("uses one trainee per Tecnico and respects the lowest progression first", () => {
    const initial = createInitialState(1_000, "", false);
    const technician = instructor(
      initial,
      "technician",
      1_000,
      ["form-1", "course-x"],
      ["form-1", "course-x"],
      ["form-1", "course-x"],
    );
    const lowerForm = instructor(initial, "lower-form", 3_000, ["form-1"], []);
    const earlierHigherForm = instructor(initial, "higher-form", 2_000, ["course-x"], []);
    const ready = {
      ...initial,
      contacts: [],
      school: { ...initial.school, currentMonth: 9, euros: 1_000 },
      collaborators: [technician, earlierHigherForm, lowerForm],
    };

    const started = processAutomaticInstructorQualifications(ready, 4_000);
    const active = started.collaborators.filter((collaborator) => collaborator.instructorCourse);

    expect(active).toHaveLength(1);
    expect(active[0].id).toBe(lowerForm.id);
    expect(active[0].instructorCourse).toMatchObject({
      formId: "form-1",
      technicianId: technician.id,
      trainingTrack: "instructor",
      trainingPhase: "instructor",
    });
    expect(started.school.euros).toBe(
      1_000 - getInternalInstructorQualificationCost(50),
    );
  });

  it("a Tecnico teaching a Corso Istruttori also teaches allievi, splitting his capacity (13/10/2026)", () => {
    const initial = createInitialState(1_000, "", false);
    const technician = instructor(
      initial,
      "sole-technician",
      1_000,
      ["form-1", "course-x"],
      ["form-1", "course-x"],
      ["form-1"],
    );
    const trainee = instructor(initial, "registered-trainee", 2_000, ["form-1"], []);
    const athlete = {
      ...initial.contacts[0],
      status: "enrolled" as const,
      forms: [] as FormId[],
      training: undefined,
    };
    const ready: GameState = {
      ...initial,
      contacts: [athlete],
      school: {
        ...initial.school,
        currentMonth: 9,
        activeMembers: 1,
        euros: 10_000,
      },
      collaborators: [technician, trainee],
      unlocks: { ...initial.unlocks, forms: true, collaborators: true },
    };

    const processed = gameReducer(ready, { type: "TICK", now: 2_000 });
    const processedTrainee = processed.collaborators.find(
      (collaborator) => collaborator.id === trainee.id,
    );

    expect(processedTrainee?.instructorCourse).toMatchObject({
      formId: "form-1",
      technicianId: technician.id,
      trainingTrack: "instructor",
      trainingPhase: "instructor",
    });
    expect(processed.contacts[0].training).toMatchObject({
      formId: "form-1",
      instructorId: technician.id,
    });
    // Corso Istruttori taught (3) + allievi (2): 60% to the course, 40% to the allievi.
    expect(processedTrainee?.instructorCourse?.trainingDurationMultiplier).toBeCloseTo(1 / 0.6);
    expect(processed.contacts[0].training?.trainingDurationMultiplier).toBeCloseTo(1 / 0.4);
  });

  it("starts the Corso Istruttori and the allievi's lessons in the same tick", () => {
    const initial = createInitialState(1_000, "", false);
    const technician = instructor(
      initial,
      "covered-technician",
      1_000,
      ["form-1"],
      ["form-1"],
      ["form-1"],
    );
    const backup = instructor(
      initial,
      "backup-instructor",
      1_500,
      ["form-1"],
      ["form-1"],
    );
    const trainee = instructor(initial, "covered-trainee", 2_000, ["form-1"], []);
    const athlete = {
      ...initial.contacts[0],
      status: "enrolled" as const,
      forms: [] as FormId[],
      training: undefined,
    };
    const ready: GameState = {
      ...initial,
      contacts: [athlete],
      school: {
        ...initial.school,
        currentMonth: 9,
        activeMembers: 1,
        euros: 1_000,
      },
      collaborators: [technician, backup, trainee],
      unlocks: { ...initial.unlocks, forms: true, collaborators: true },
    };

    const processed = gameReducer(ready, { type: "TICK", now: 4_000 });
    const processedTrainee = processed.collaborators.find(
      (collaborator) => collaborator.id === trainee.id,
    );

    expect(processedTrainee?.instructorCourse).toMatchObject({
      technicianId: technician.id,
      trainingTrack: "instructor",
      trainingPhase: "instructor",
    });
    expect(processed.contacts[0].training).toMatchObject({ formId: "form-1" });
  });

  it("requires an aspiring Instructor to be assigned to the Instructor role", () => {
    const initial = createInitialState(1_000, "", false);
    const technician = instructor(
      initial,
      "eligibility-technician",
      1_000,
      ["form-1"],
      ["form-1"],
      ["form-1"],
    );
    const nonInstructor = {
      ...instructor(initial, "non-instructor", 2_000, ["form-1"], []),
      assignment: "writing" as const,
    };
    const ready = {
      ...initial,
      contacts: [],
      school: { ...initial.school, currentMonth: 9, euros: 1_000 },
      collaborators: [technician, nonInstructor],
    };

    const prioritized = processPriorityInstructorQualifications(ready, 4_000);
    const standard = processAutomaticInstructorQualifications(ready, 4_000);

    expect(prioritized).toBe(ready);
    expect(standard).toBe(ready);
    expect(nonInstructor.training).toBeUndefined();
  });

  it("prefers the most useful certificate, then the earliest collaborator", () => {
    const initial = createInitialState(1_000, "", false);
    const technician = instructor(
      initial,
      "branch-technician",
      1_000,
      ["form-3-long", "form-3-staff"],
      ["form-3-long", "form-3-staff"],
      ["form-3-long", "form-3-staff"],
    );
    const longCandidate = instructor(initial, "long", 1_500, ["form-3-long"], []);
    const laterStaff = instructor(initial, "staff-later", 3_000, ["form-3-staff"], []);
    const earlierStaff = instructor(initial, "staff-earlier", 2_000, ["form-3-staff"], []);
    const waitingStudents = [0, 1].map((index) => ({
      ...initial.contacts[index],
      id: `waiting-staff-${index}`,
      status: "enrolled" as const,
      forms: ["form-1", "course-x", "form-2", "course-y"] as FormId[],
      formBranchPreferences: ["Staffa" as const],
    }));
    const ready = {
      ...initial,
      contacts: waitingStudents,
      school: { ...initial.school, currentMonth: 9, euros: 5_000 },
      collaborators: [technician, longCandidate, laterStaff, earlierStaff],
    };

    const started = processAutomaticInstructorQualifications(ready, 4_000);
    const trainee = started.collaborators.find((collaborator) => collaborator.instructorCourse);

    expect(trainee?.id).toBe(earlierStaff.id);
    expect(trainee?.instructorCourse?.formId).toBe("form-3-staff");
  });

  it("counts duplicated legacy branch preferences only once in qualification demand", () => {
    const initial = createInitialState(1_000, "", false);
    const technician = instructor(
      initial,
      "legacy-demand-technician",
      1_000,
      ["form-3-long", "form-3-staff"],
      ["form-3-long", "form-3-staff"],
      ["form-3-long", "form-3-staff"],
    );
    const longCandidate = instructor(
      initial,
      "legacy-long-candidate",
      1_500,
      ["form-3-long"],
      [],
    );
    const staffCandidate = instructor(
      initial,
      "legacy-staff-candidate",
      2_000,
      ["form-3-staff"],
      [],
    );
    const coreForms = ["form-1", "course-x", "form-2", "course-y"] as FormId[];
    const longStudent = {
      ...initial.contacts[0],
      status: "enrolled" as const,
      forms: coreForms,
      formBranchPreferences: ["Spada Lunga" as const],
    };
    const legacyStaffStudent = {
      ...initial.contacts[1],
      status: "enrolled" as const,
      forms: coreForms,
      formBranchPreferences: ["Staffa" as const, "Staffa" as const],
    };
    const ready: GameState = {
      ...initial,
      contacts: [longStudent, legacyStaffStudent],
      school: { ...initial.school, currentMonth: 9, euros: 5_000 },
      collaborators: [technician, staffCandidate, longCandidate],
    };

    const started = processAutomaticInstructorQualifications(ready, 4_000);
    const trainee = started.collaborators.find((collaborator) => collaborator.instructorCourse);

    expect(trainee?.id).toBe(longCandidate.id);
    expect(trainee?.instructorCourse?.formId).toBe("form-3-long");
  });

  it("combines PagoSport and summer speed additively, then applies the teaching slowdown", () => {
    const initial = createInitialState(1_000, "", false);
    const technician = instructor(
      initial,
      "speed-technician",
      1_000,
      ["form-1"],
      ["form-1"],
      ["form-1"],
    );
    const technicalTraining = {
      formId: "form-1" as const,
      startedAt: 1_000,
      completesAt: 2_000,
      trainingTrack: "technician" as const,
      trainingPhase: "technician" as const,
    };
    const summerPago = {
      ...initial,
      school: { ...initial.school, currentMonth: 7 },
      collaborators: [{ ...technician, technicianCourse: technicalTraining }],
      upgrades: { ...initial.upgrades, pagosport: 3 },
    };

    expect(getTrainingDurationMultiplier(
      summerPago,
      technician.id,
      technicalTraining,
    )).toBeCloseTo(1 / 3);
    expect(getTrainingDurationMultiplier(
      summerPago,
      technician.id,
      { ...technicalTraining, trainingTrack: "instructor", trainingPhase: "instructor" },
    )).toBeCloseTo(1 / 2.5);
    expect(getTrainingDurationMultiplier(
      summerPago,
      technician.id,
      { ...technicalTraining, trainingTrack: "athlete", trainingPhase: "athlete" },
    )).toBeCloseTo(1 / 1.5);
    expect(getTrainingDurationMultiplier(
      summerPago,
      technician.id,
      {
        ...technicalTraining,
        formId: "agonist-course",
        trainingTrack: "agonist",
        trainingPhase: "agonist",
      },
    )).toBeCloseTo(1 / 1.5);

    const teaching = {
      ...summerPago,
      contacts: [{
        ...initial.contacts[0],
        status: "enrolled" as const,
        training: {
          formId: "form-1" as const,
          startedAt: 1_000,
          completesAt: 50_000,
          instructorId: technician.id,
        },
      }],
    };
    expect(getTrainingDurationMultiplier(
      teaching,
      technician.id,
      technicalTraining,
    )).toBe(1);
  });

  it("updates e-Learning Istruttori before those who do not teach the Form yet", () => {
    const initial = createInitialState(1_000, "", false);
    const technician = instructor(initial, "refresh-technician", 1_000, ["form-1"], ["form-1"], ["form-1"]);
    const eLearner: Collaborator = {
      ...instructor(initial, "e-learner", 1_500, ["form-1"], ["form-1"]),
      eLearningInstructorForms: ["form-1"],
    };
    const newcomer = instructor(initial, "newcomer", 3_000, ["form-1"], []);
    const ready = {
      ...initial,
      contacts: [],
      school: { ...initial.school, currentMonth: 9, euros: 1_000 },
      collaborators: [technician, eLearner, newcomer],
    };

    // 15/10/2026: the Corso di aggiornamento comes first.
    const first = processAutomaticInstructorQualifications(ready, 4_000);
    expect(first.collaborators[1].instructorCourse).toMatchObject({ technicianId: technician.id, refresher: true });
    expect(first.collaborators[2].instructorCourse).toBeUndefined();

    const alone = { ...ready, collaborators: [technician, eLearner] };
    const refreshed = processAutomaticInstructorQualifications(alone, 4_000);
    const training = refreshed.collaborators[1].instructorCourse;
    expect(training).toMatchObject({
      formId: "form-1",
      technicianId: technician.id,
      trainingPhase: "instructor",
      refresher: true,
    });
    expect(refreshed.school.euros).toBeCloseTo(
      1_000 - getInternalInstructorQualificationCost(50) * 0.25,
    );
    const normal = processAutomaticInstructorQualifications(
      { ...ready, collaborators: [technician, newcomer] },
      4_000,
    );
    const normalDuration = (normal.collaborators[1].instructorCourse?.completesAt ?? 0) - 4_000;
    expect((training?.completesAt ?? 0) - 4_000).toBeCloseTo(normalDuration / 2, -1);
  });

  it("prenota e avvia il corso Tecnici di Forma 2 senza aver frequentato Corso X", () => {
    const initial = createInitialState(1_000, "", false);
    const candidate = instructor(initial, "candidate", 1_000,
      ["form-1", "form-2"], ["form-1", "form-2", "course-x"], ["form-1"]);
    const ready = {
      ...initial,
      school: { ...initial.school, currentMonth: 9, euros: 5_000 },
      collaborators: [candidate],
      upgrades: { ...initial.upgrades, "project-x": 1, "sis-accreditation": 1 },
    };
    const booked = bookTechnicianCourse(ready, candidate.id, "form-2", 2_000);
    expect(booked.collaborators[0].technicianCourseReservation?.formId).toBe("form-2");
    const summer = processTechnicianCourseReservations({
      ...booked, school: { ...booked.school, currentMonth: 19 },
    }, 3_000);
    const course = summer.collaborators[0].technicianCourse;
    expect(course?.formId).toBe("form-2");
    const finished = resolveFormTraining({ ...summer, randomSeed: 1 }, candidate.id,
      course!.completesAt, { addMessage, recruitCollaborator });
    expect(finished.collaborators[0].technicianForms).toEqual(["form-1", "form-2", "course-x"]);
    expect(finished.collaborators[0].forms).toEqual(["form-1", "course-x", "form-2"]);
  });

  it("abilita separatamente a Forma 1 e Forma 2 e solo allora assegna il titolo di Corso X", () => {
    const initial = createInitialState(1_000, "", false);
    const known: FormId[] = ["form-1", "course-x", "form-2"];
    const technician = instructor(initial, "technician", 1_000, known, known, known);
    const trainee = instructor(initial, "trainee", 2_000, ["form-1", "form-2"], []);
    const ready: GameState = {
      ...initial,
      contacts: [],
      school: { ...initial.school, currentMonth: 9, euros: 100_000 },
      collaborators: [technician, trainee],
      upgrades: { ...initial.upgrades, "project-x": 1, "sis-accreditation": 1 },
    };
    const finish = (state: GameState) => {
      const course = state.collaborators[1].instructorCourse!;
      course.examWaived = true;
      return resolveFormTraining(state, trainee.id, course.completesAt, { addMessage, recruitCollaborator });
    };

    const first = processPriorityInstructorQualifications(ready, 4_000);
    expect(first.collaborators[1].instructorCourse).toMatchObject({
      formId: "form-1",
      technicianId: technician.id,
      trainingPhase: "instructor",
    });
    const afterFirst = finish(first);
    expect(afterFirst.collaborators[1].instructorForms).toEqual(["form-1"]);
    expect(afterFirst.collaborators[1].forms).toEqual(["form-1", "form-2"]);

    const second = processAutomaticInstructorQualifications(afterFirst, 100_000);
    expect(second.collaborators[1].instructorCourse?.formId).toBe("form-2");
    const qualified = finish(second);
    expect(qualified.collaborators[1].instructorForms).toEqual(["form-1", "form-2", "course-x"]);
    expect(qualified.collaborators[1].forms).toEqual(known);
    expect(qualified.collaborators[1].formTrainingYearCount).toBeUndefined();
    expect(qualified.collaborators[1].training).toBeUndefined();
    expect(qualified.equipment).toEqual(ready.equipment);
    expect(qualified.school.euros).toBe(ready.school.euros -
      getInternalInstructorQualificationCost(50) - getInternalInstructorQualificationCost(250));
    expect(processAutomaticInstructorQualifications(qualified, 200_000)).toBe(qualified);
    expect(bookTechnicianCourse(qualified, trainee.id, "course-x", 200_000)).toBe(qualified);
  });

  it.each(["running", "waitingForEquipment"] as const)(
    "libera il recupero X in parallelo (%s) quando arriva il secondo attestato",
    (status) => {
      const state = createInitialState(1_000, "", false);
      const person = instructor(state, "trainee", 1_000, ["form-1", "form-2"], ["form-2"]);
      state.equipment = { ...state.equipment, totalSwords: 2, availableSwords: 0, damagedSwords: 0 };
      state.collaborators = [{
        ...person,
        training: {
          formId: "course-x", trainingTrack: "athlete", status, equipmentUsed: 1,
          startedAt: 1_000, completesAt: 9_000,
        },
        instructorCourse: {
          formId: "form-1", trainingTrack: "instructor", examWaived: true,
          startedAt: 1_000, completesAt: 2_000,
        },
      }];
      const result = resolveFormTraining(state, person.id, 2_000, { addMessage, recruitCollaborator });
      expect(result.collaborators[0].forms).toEqual(["form-1", "course-x", "form-2"]);
      expect(result.collaborators[0].training).toBeUndefined();
      expect(result.equipment.availableSwords).toBe(status === "running" ? 1 : 0);
    },
  );
});
