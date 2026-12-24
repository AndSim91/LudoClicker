import { useState } from "react";
import { ProgressBar } from "../../components/common/ProgressBar";
import { getFormDefinition, getTrainingCourseTitle, isAgonistCourse } from "../../content/forms";
import { getInstructorTrainingProgress } from "./instructorGroupPresentation";
import type { InstructorTeachingEntry } from "./TrainingControl";

export function InstructorStudentStrip({
  students,
  now,
  agonistCourseUnlocked,
}: {
  students: readonly InstructorTeachingEntry[];
  now: number;
  agonistCourseUnlocked: boolean;
}) {
  const [selectedId, setSelectedId] = useState<string>();
  const selected = students.find(student => student.id === selectedId);
  const single = students.length === 1;

  function courseTitle({ training }: InstructorTeachingEntry) {
    return getTrainingCourseTitle(training.formId, agonistCourseUnlocked, training.agonistCourseGrantsStats);
  }

  return (
    <div className="instructor-compact-activity-list card-student-list" aria-label="Allievi seguiti">
      <div className="card-students">
        {students.map(student => {
          const { id, displayName, training } = student;
          const firstName = student.firstName ?? displayName.split(" ", 1)[0];
          const lastName = displayName.slice(firstName.length).trim();
          const title = courseTitle(student);
          const form = isAgonistCourse(training.formId) ? undefined : getFormDefinition(training.formId);
          const grantsStats = training.agonistCourseGrantsStats ?? agonistCourseUnlocked;
          const shortTitle = form?.shortName ?? (grantsStats ? "Agonisti" : "Arena");
          const progress = getInstructorTrainingProgress(training, now);
          const expanded = selectedId === id;
          return (
            <div className="card-student" key={id}>
              <button
                type="button"
                aria-label={`${displayName} · ${title}`}
                aria-expanded={expanded}
                onClick={() => setSelectedId(expanded ? undefined : id)}
              >
                <span className="game-title">{single ? displayName : firstName}</span>
                {!single && <span className="game-title card-student-surname">{lastName}</span>}
                <span className="card-student-course">
                  {form && !form.branch ? title : shortTitle}
                </span>
              </button>
              {training.status === "waitingForEquipment" ? (
                <span className="card-student-wait">In attesa di spade</span>
              ) : (
                <span className="card-student-progress">
                  <ProgressBar variant="circular" label={`Formazione di ${displayName}`} value={progress}
                    durationMs={training.completesAt - training.startedAt} />
                  <span aria-hidden="true">{Math.round(progress)}%</span>
                </span>
              )}
            </div>
          );
        })}
      </div>
      {selected && (
        <div className="card-student-detail">{selected.displayName} · {courseTitle(selected)}</div>
      )}
    </div>
  );
}
