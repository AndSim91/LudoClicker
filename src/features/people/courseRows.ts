import { getTechnicianCourseCost } from "../../content/forms";
import { applyQualifyingCourseDiscount, isSISTechnicianCourseUnlocked } from "../../content/upgrades";
import { getTrainingInstructors, QUICK_TRAINING_FORM_ORDER, rankTrainingInstructors } from "../../game/quickTeacherTraining";
import type { FormId, GameState, TrainingCourseId } from "../../game/types";
import { formatCurrency, formatWholeCurrency } from "../../shared/formatters";
import type { TrainingOption } from "./TrainingOptionPicker";
import { getTechnicianCourseDefinitions, getTrainingDefinitions, getTrainingOffer } from "./trainingOptions";

interface Course extends TrainingOption {
  personId: string;
  cost: number;
  action: string;
}

export function coursePrice(cost: number) {
  return Number.isInteger(cost) ? formatWholeCurrency(cost) : formatCurrency(cost);
}

function courseRow(count: number, courses: Map<FormId, Course>, busy: TrainingCourseId[], reserved = 0, waiting = 0) {
  const options = QUICK_TRAINING_FORM_ORDER.flatMap((id) => courses.get(id) ?? []);
  return { count, options, busy, reserved, waiting };
}

export type CourseRowData = ReturnType<typeof courseRow>;

/** Conta le persone una volta per ruolo. Ogni Forma va al primo idoneo per Maestria e Stile. */
export function getCourseRows(state: GameState, automatic: boolean) {
  const instructors = new Map<FormId, Course>();
  const technicians = new Map<FormId, Course>();
  const studying: TrainingCourseId[] = [];
  const sis: TrainingCourseId[] = [];
  const sisUnlocked = isSISTechnicianCourseUnlocked(state.upgrades);
  let available = 0;
  let bookable = 0;
  let reserved = 0;
  let waiting = 0;

  // In automatico l'ufficio ha già scelto i candidati. Qui servono solo i totali.
  const candidates = automatic ? getTrainingInstructors(state) : rankTrainingInstructors(state);
  for (const person of candidates) {
    // Max può avviare in parallelo il corso da allievo e l’abilitazione.
    if (person.instructorCourse || person.training) {
      if (person.instructorCourse) studying.push(person.instructorCourse.formId);
      if (person.training) {
        studying.push(person.training.formId);
        if (person.training.status === "waitingForEquipment") waiting++;
      }
    } else {
      const choices = getTrainingDefinitions(state, person, person);
      if (choices.available.length) available++;
      for (const definition of automatic ? [] : choices.available) {
        if (instructors.has(definition.id)) continue;
        const qualification = choices.qualification.includes(definition);
        const offer = getTrainingOffer(state, person.id, person, definition, qualification, "standard");
        instructors.set(definition.id, {
          definition, personId: person.id, ...offer, costLabel: coursePrice(offer.cost),
        });
      }
    }

    if (!sisUnlocked) continue;
    const booked = person.technicianCourse ?? person.technicianCourseReservation;
    if (booked) {
      sis.push(booked.formId);
      if (person.technicianCourseReservation) reserved++;
      continue;
    }
    const forms = getTechnicianCourseDefinitions(person);
    if (forms.length) bookable++;
    for (const definition of automatic ? [] : forms) {
      if (technicians.has(definition.id)) continue;
      const cost = applyQualifyingCourseDiscount(state.upgrades, getTechnicianCourseCost(definition.cost));
      technicians.set(definition.id, {
        definition, personId: person.id, action: "Prenota", cost, costLabel: coursePrice(cost),
      });
    }
  }

  return {
    instructor: courseRow(available, instructors, studying, 0, waiting),
    technician: sisUnlocked ? courseRow(bookable, technicians, sis, reserved) : undefined,
  };
}
