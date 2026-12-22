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

function CourseRow({ data, state, technician, onStart }: {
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
  const shortfall = selected ? selected.cost - getSpendableEuros(state) : 0;
  const price = selected && `${selected.action} · ${selected.cost === 0 ? "Gratis" : selected.costLabel}`;
  const blocked = isDebtBlocked(state) && shortfall > 0;

  return (
    <div className={`instructor-available-row${technician ? " is-technician" : ""}`} role="group" aria-label={`Corsi ${role}`}>
      <div className="course-role">
        <strong>{role} <b title={`Collaboratori disponibili: ${count}`}>{count}</b></strong>
        {(selected || reserved > 0) && <small title={paused ? "La prenotazione resta valida. Riattiva l’insegnamento automatico per iniziare." : undefined}>
          {paused ? `Da ${month} · in pausa` : timing}
        </small>}
      </div>
      {selected ? (
        <>
          <TrainingShortcuts options={options} selected={selected.definition.id} onSelect={setForm} />
          <button type="button" className="course-action" title={`${selected.definition.longName} · ${price}`}
            data-tutorial-region={!technician && selected.cost === 0 ? "instructor-course" : undefined}
            disabled={!onStart || shortfall > 0}
            onClick={() => onStart?.(selected.personId, selected.definition.id)}>
            {blocked ? "Debito scaduto" : shortfall > 0 ? `Mancano ${coursePrice(shortfall)}` : price}
          </button>
        </>
      ) : <CourseStatus data={data} />}
    </div>
  );
}

export function AvailableCourses({ state: stateOverride, onStartTraining, onBookTechnicianCourse }:
  Pick<CourseActions, "onStartTraining" | "onBookTechnicianCourse"> & { state?: GameState }) {
  const state = useGameStateSlices(
    ["automation", "collaboratorManagement", "collaborators", "contacts", "debt", "network", "school", "tutorial", "unlocks", "upgrades"],
    stateOverride,
  );
  const rows = useMemo(() => state.unlocks.forms && state.collaborators.some((person) => person.assignment === "instructor")
    ? getCourseRows(state) : undefined, [state]);

  return (
    <section className="instructor-available-courses" aria-label="Organizza corsi">
      {rows ? (
        <>
          <CourseRow data={rows.instructor} state={state} onStart={onStartTraining} />
          {rows.technician && <CourseRow technician data={rows.technician} state={state} onStart={onBookTechnicianCourse} />}
        </>
      ) : <p>{!state.unlocks.forms ? "I corsi si aprono con le Forme."
        : state.collaboratorManagement.automaticShares
          ? "Assegna personale agli Istruttori da Palestra → Assegnazione automatica."
          : "Aggiungi un Istruttore con il pulsante + per organizzare i corsi."}</p>}
    </section>
  );
}
