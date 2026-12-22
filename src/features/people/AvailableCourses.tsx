import { useState } from "react";
import { Icon } from "../../components/common/Icon";
import type { Collaborator, GameState } from "../../game/types";
import { InstructorQualificationTraining, type CourseActions } from "./TrainingControl";

export function AvailableCourses({
  state, candidates, technicians, collaboratorsById, onStartTraining, onOpen,
}: CourseActions & {
  state?: GameState;
  candidates: Collaborator[];
  technicians?: number;
  onOpen: () => void;
}) {
  const [selectedId, setSelectedId] = useState("");
  const person = candidates.find(({ id }) => id === selectedId) ?? candidates[0];
  const empty = !person && !technicians;

  return (
    <div className="instructor-available-courses" role="group" aria-label="Corsi Istruttori">
      <div className="instructor-available-row">
        <span><b>{candidates.length}</b> {candidates.length === 1 ? "Corso Istruttori" : "Corsi Istruttori"}</span>
        {candidates.length > 1 ? (
          <select aria-label="Scegli istruttore" value={person.id} title={person.displayName}
            onChange={(event) => setSelectedId(event.target.value)}>
            {candidates.map(({ id, displayName }) => <option key={id} value={id}>{displayName}</option>)}
          </select>
        ) : person && <strong title={person.displayName}>{person.displayName}</strong>}
      </div>
      {person && (
        <InstructorQualificationTraining
          key={person.id}
          collaborator={person}
          collaboratorsById={collaboratorsById}
          state={state}
          onStartTraining={onStartTraining}
          variant="shortcuts"
        />
      )}
      <div className="instructor-available-row is-technician">
        {technicians !== undefined && <span><b>{technicians}</b> {technicians === 1 ? "Corso Tecnici" : "Corsi Tecnici"}</span>}
        <button type="button" className="instructor-available-go" disabled={empty} onClick={onOpen}
          aria-label={empty ? undefined : "Apri il Centro didattico"}>
          {empty ? "Nessun corso da avviare" : <>Centro didattico <Icon name="arrowRight" /></>}
        </button>
      </div>
    </div>
  );
}
