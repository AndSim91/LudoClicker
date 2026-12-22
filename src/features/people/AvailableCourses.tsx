import { useMemo, useState } from "react";
import { getFormLogo } from "../../content/formLogos";
import { getTrainingCourseTitle, isInstructorForm } from "../../content/forms";
import { getGameMonthName } from "../../game/calendar";
import { getSpendableEuros, isDebtBlocked } from "../../game/debt";
import { useGameStateSlices } from "../../game/GameStateContext";
import { getNextSISStartMonth } from "../../game/teacherTrainingFlow";
import type { FormId, GameState } from "../../game/types";
import { coursePrice, getCourseRows, type CourseRowData } from "./courseRows";
import { getSelectedTrainingOption } from "./peoplePresentation";
import type { CourseActions } from "./TrainingControl";
import { QuickTeacherTraining } from "./QuickTeacherTraining";
import type { StartQuickTraining } from "./TrainingMaxButton";
import type { QuickTrainingPlan } from "./useQuickTrainingPreviews";
import { TrainingShortcuts } from "./TrainingShortcuts";

function CourseStatus({ data }: { data: CourseRowData }) {
  const { busy, reserved, waiting } = data;
  if (!busy.length) return <span className="course-empty is-unavailable">Nessuna Forma disponibile</span>;
  const single = busy.length === 1 ? busy[0] : undefined;
  const ongoing = busy.length - reserved - waiting;
  let status = "In corso";
  if (waiting) status = ongoing ? `${waiting} in attesa di spade` : "In attesa di spade";
  if (reserved) status = ongoing ? `${reserved} in attesa · ${ongoing} in corso` : single ? "Prenotato" : "Prenotati";
  return (
    <>
      <span className="course-empty">
        {single && isInstructorForm(single) && <img src={getFormLogo(single).assetPath} alt="" />}
        {single ? getTrainingCourseTitle(single) : `${busy.length} corsi`}
      </span>
      <span className="course-status" role="status">{status}</span>
    </>
  );
}

interface TrainingOffice {
  instructor: QuickTrainingPlan;
  technician?: QuickTrainingPlan;
  onStart: StartQuickTraining;
}

function courseActivity({ busy, reserved, waiting }: CourseRowData) {
  const ongoing = busy.length - reserved - waiting;
  if (reserved && ongoing) return `${ongoing} in corso · ${reserved} pren.`;
  if (reserved) return `${reserved} ${reserved === 1 ? "prenotato" : "prenotati"}`;
  if (waiting && ongoing) return `${ongoing} in corso · ${waiting} in attesa`;
  if (ongoing) return `${ongoing} in corso`;
  if (waiting) return `${waiting} in attesa di spade`;
}

function CourseRow({ data, state, technician, onStart, office }: {
  office?: TrainingOffice;
  data: CourseRowData;
  state: GameState;
  technician?: boolean;
  onStart?: CourseActions["onStartTraining"];
}) {
  const [form, setForm] = useState<FormId | "">("");
  const { count, options, reserved } = data;
  const selected = getSelectedTrainingOption(options, form);
  const role = technician ? "Tecnici SIS" : "Istruttori";
  const month = getGameMonthName(getNextSISStartMonth(state.school.currentMonth)).toLowerCase();
  const paused = technician && !state.automation.autoTeachingEnabled;
  const timing = technician ? `Avvio da ${month}` : "Avvio immediato";
  const plan = technician ? office?.technician : office?.instructor;
  const activity = plan && courseActivity(data);
  const hint = paused ? `Da ${month}. Riattiva l’insegnamento automatico per iniziare.` : timing;
  const shortfall = selected ? selected.cost - getSpendableEuros(state) : 0;
  const price = selected?.cost === 0 ? "Gratis" : selected?.costLabel;
  const blocked = isDebtBlocked(state) && shortfall > 0;

  return (
    <div className={`instructor-available-row${technician ? " is-technician" : ""}${office ? " has-max" : ""}`} role="group" aria-label={`Corsi ${role}`}>
      <div className="course-role">
        <strong>{role}{!plan && <> <b title={`Collaboratori disponibili: ${count}`}>{count}</b></>}</strong>
        {(plan ? plan.next : selected || reserved > 0) && (
          <small title={hint}>
            {activity || <>
              <span className="course-detail">{paused ? `Da ${month} · in pausa` : timing}</span>
              <span className="course-detail-short">{paused ? "In pausa" : technician ? `Da ${month}` : "Da subito"}</span>
            </>}
          </small>
        )}
      </div>
      {office && plan ? (
        <QuickTeacherTraining kind={technician ? "technician" : "instructor"} plan={plan}
          onStart={office.onStart} activity={activity} blocked={isDebtBlocked(state)} />
      ) : selected ? (
        <>
          <TrainingShortcuts options={options} selected={selected.definition.id} onSelect={setForm} />
          <button type="button" className="course-action" title={`${selected.definition.longName} · ${selected.action} · ${price}`}
            data-tutorial-region={!technician && selected.cost === 0 ? "instructor-course" : undefined}
            disabled={!onStart || shortfall > 0}
            onClick={() => onStart?.(selected.personId, selected.definition.id)}>
            {blocked ? "Debito scaduto" : shortfall > 0 ? `Mancano ${coursePrice(shortfall)}` : (
              <><span>{selected.action}</span><span className="course-price">{price}</span></>
            )}
          </button>
        </>
      ) : <CourseStatus data={data} />}
    </div>
  );
}

export function AvailableCourses({ state: stateOverride, onStartTraining, onBookTechnicianCourse, office }:
  Pick<CourseActions, "onStartTraining" | "onBookTechnicianCourse"> & { state?: GameState; office?: TrainingOffice }) {
  const state = useGameStateSlices(
    ["automation", "collaboratorManagement", "collaborators", "contacts", "debt", "network", "school", "tutorial", "unlocks", "upgrades"],
    stateOverride,
  );
  const automatic = Boolean(office);
  const rows = useMemo(() => state.unlocks.forms && state.collaborators.some((person) => person.assignment === "instructor")
    ? getCourseRows(state, automatic) : undefined, [state, automatic]);

  return (
    <section className="instructor-available-courses" aria-label="Organizza corsi">
      {rows ? (
        <>
          <CourseRow data={rows.instructor} state={state} office={office} onStart={onStartTraining} />
          {rows.technician && <CourseRow technician data={rows.technician} state={state} office={office} onStart={onBookTechnicianCourse} />}
        </>
      ) : <p>{!state.unlocks.forms ? "I corsi si aprono con le Forme."
        : state.collaboratorManagement.automaticShares
          ? "Assegna personale agli Istruttori da Palestra → Assegnazione automatica."
          : "Aggiungi un Istruttore con il pulsante + per organizzare i corsi."}</p>}
    </section>
  );
}
