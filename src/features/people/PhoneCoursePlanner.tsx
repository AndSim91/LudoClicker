import { useState } from "react";
import { Icon } from "../../components/common/Icon";
import { isSISTechnicianCourseUnlocked } from "../../content/upgrades";
import { getGameMonthName } from "../../game/calendar";
import { useGameStateSlices } from "../../game/GameStateContext";
import type { QuickTrainingKind } from "../../game/quickTeacherTraining";
import { getContactsById } from "../../game/runtimeIndexes";
import { getNextSISStartMonth } from "../../game/teacherTrainingFlow";
import type { Collaborator, FormId, GameState } from "../../game/types";
import { CollaboratorAvatar } from "./CollaboratorAvatar";
import { QuickTeacherTraining } from "./QuickTeacherTraining";
import { InstructorQualificationTraining, InstructorTechnicianTraining } from "./TrainingControl";
import type { QuickTrainingPreviews } from "./useQuickTrainingPreviews";

export interface PhoneCourseActions {
  collaboratorsById: Map<string, Collaborator>;
  onStartTraining: (personId: string, formId: FormId) => void;
  onBookTechnicianCourse?: (collaboratorId: string, formId: FormId) => void;
}

const PAGE_SIZE = 4;

export function PhoneCoursePlanner({
  state: stateOverride, instructors, candidates, leaving, previews, onQuickTeacherTraining, onOpenCentre, ...actions
}: PhoneCourseActions & {
  state?: GameState;
  instructors: Collaborator[];
  candidates: Record<QuickTrainingKind, Collaborator[]>;
  leaving: ReadonlySet<string>;
  previews: QuickTrainingPreviews;
  onQuickTeacherTraining?: (kind: QuickTrainingKind, max?: boolean) => void;
  onOpenCentre: () => void;
}) {
  const state = useGameStateSlices([
    "appearancePurchases", "automation", "collaboratorManagement", "contacts", "school", "unlocks", "upgrades",
  ], stateOverride);
  const [selected, setSelected] = useState<QuickTrainingKind>("instructor");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(0);
  const [onlyAvailable, setOnlyAvailable] = useState(false);
  const sis = isSISTechnicianCourseUnlocked(state.upgrades);
  const kind = sis ? selected : "instructor";
  const teaching = kind === "instructor";
  const contacts = getContactsById(state.contacts);
  const large = instructors.length > PAGE_SIZE;
  const roster = large && onlyAvailable ? candidates[kind] : instructors;
  const search = query.trim().toLowerCase();
  const matches = search ? roster.filter(person => person.displayName.toLowerCase().includes(search)) : roster;
  const pages = Math.ceil(matches.length / PAGE_SIZE);
  const current = Math.max(0, Math.min(page, pages - 1));
  const first = current * PAGE_SIZE;
  const nextSIS = getGameMonthName(getNextSISStartMonth(state.school.currentMonth)).toLowerCase();

  const switchCourse = (id: QuickTrainingKind, label: string) => (
    <button type="button" aria-pressed={kind === id}
      aria-label={label} title={`${candidates[id].length} corsi disponibili`}
      onClick={() => { setSelected(id); setPage(0); }}>
      {label} <b>{candidates[id].length}</b>
    </button>
  );

  return (
    <section className={`course-planner is-${kind}`} aria-label="Organizza corsi">
      {state.unlocks.forms && instructors.length > 0 ? <>
        {sis ? (
          <div className="course-switch" role="group" aria-label="Tipo di corso">
            {switchCourse("instructor", "Istruttori")}
            {switchCourse("technician", "Tecnici SIS")}
          </div>
        ) : <h3>Corsi istruttori</h3>}
        {!teaching && <p className="course-start-month">
          Partenza da {nextSIS}. {state.automation.autoTeachingEnabled
            ? "Il corso inizia appena l’istruttore è libero."
            : "Per iniziare, riattiva l’insegnamento automatico."}
        </p>}
        {onQuickTeacherTraining && (
          <QuickTeacherTraining only={kind} previews={previews} currentMonth={state.school.currentMonth} onStart={onQuickTeacherTraining} />
        )}
        {(large || query) && (
          <div className="course-navigation">
            <input type="search" aria-label="Cerca istruttore" placeholder="Cerca per nome" value={query}
              onChange={event => { setQuery(event.target.value); setPage(0); }} />
            {pages > 1 && <>
              <button type="button" aria-label="Istruttori precedenti" disabled={!current} onClick={() => setPage(current - 1)}>
                <Icon name="arrowRight" />
              </button>
              <span>{current + 1}/{pages}</span>
              <button type="button" aria-label="Istruttori successivi" disabled={current === pages - 1} onClick={() => setPage(current + 1)}>
                <Icon name="arrowRight" />
              </button>
            </>}
          </div>
        )}
        {large && <label className="course-available">
          <input type="checkbox" checked={onlyAvailable}
            onChange={event => { setOnlyAvailable(event.target.checked); setPage(0); }} />
          Solo corsi disponibili
        </label>}
        {!matches.length && <p>{!search && onlyAvailable ? "Nessun corso disponibile." : "Nessun istruttore trovato."}</p>}
        {matches.slice(first, first + PAGE_SIZE).map(person => {
          const busy = teaching ? person.instructorCourse ?? person.training
            : person.technicianCourse ?? person.technicianCourseReservation;
          const props = { ...actions, state: stateOverride, collaborator: person };
          return (
            <div key={person.id} className="course-person" role="group" aria-label={person.displayName}>
              <div className="course-person-name">
                <CollaboratorAvatar collaborator={person} contact={contacts.get(person.contactId)} owned={state.appearancePurchases} />
                <strong>{person.displayName}</strong>
              </div>
              {leaving.has(person.id) && !busy ? <span>In attesa di cambio settore</span>
                : teaching ? <InstructorQualificationTraining {...props} />
                : !busy && !person.instructorForms.length ? <span>Serve prima un’abilitazione da istruttore.</span>
                : <InstructorTechnicianTraining {...props} />}
            </div>
          );
        })}
      </> : <p>{!state.unlocks.forms ? "I corsi si aprono con le Forme."
        : state.collaboratorManagement.automaticShares
          ? "Assegna personale agli Istruttori da Palestra → Assegnazione automatica."
          : "Aggiungi un istruttore con il pulsante + per organizzare i corsi."}</p>}
      <button type="button" className="course-centre" onClick={onOpenCentre}>
        Centro didattico <Icon name="arrowRight" />
      </button>
    </section>
  );
}
