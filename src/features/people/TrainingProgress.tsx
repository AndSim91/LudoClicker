import { getAgonistCourseLogo, getFormLogo } from "../../content/formLogos";
import { getTrainingCourseTitle, isAgonistCourse } from "../../content/forms";
import { GAME_CONFIG } from "../../game/config";
import { useGameTime } from "../../game/GameTimeContext";
import { getTrainingPhase } from "../../game/teacherTrainingFlow";
import type { Collaborator, FormTraining } from "../../game/types";
import { getInstructorTrainingProgress } from "./instructorGroupPresentation";

interface TrainingProgressProps {
  training: FormTraining;
  displayName: string;
  collaboratorsById: ReadonlyMap<string, Collaborator>;
  courseXUnlocked: boolean;
  agonistCourseUnlocked: boolean;
  variantClass: string;
}

export function TrainingProgress({
  training,
  displayName,
  collaboratorsById,
  courseXUnlocked,
  agonistCourseUnlocked,
  variantClass,
}: TrainingProgressProps) {
  const { formId, instructorId, technicianId, agonistCourseGrantsStats } = training;
  const waiting = training.status === "waitingForEquipment";
  const now = useGameTime(!waiting, GAME_CONFIG.progressUpdateIntervalMs);
  const progress = getInstructorTrainingProgress(training, now);
  const phase = getTrainingPhase(training);
  // Un vecchio salvataggio può avere un Corso X attivo prima dello sblocco.
  const hidden = formId === "course-x" && !courseXUnlocked;
  const logo = hidden ? undefined : isAgonistCourse(formId)
    ? getAgonistCourseLogo(agonistCourseGrantsStats ?? agonistCourseUnlocked)
    : getFormLogo(formId);
  const title = hidden
    ? "Formazione precedente in corso"
    : getTrainingCourseTitle(formId, agonistCourseUnlocked, agonistCourseGrantsStats);
  const course = training.refresher ? "Corso di aggiornamento"
    : phase === "instructor" ? "Corso Istruttori"
    : phase === "technician" ? "Corso Tecnico SIS"
    : phase === "athlete" ? "Corso Allievi"
    : undefined;
  const instructor = instructorId && collaboratorsById.get(instructorId);
  const technician = technicianId && collaboratorsById.get(technicianId);
  const details = [
    instructor && `con ${instructor.displayName}`,
    technician && `con il Tecnico ${technician.displayName}`,
    training.trainingTrack === "combined-instructor" && phase === "athlete" && "attestato incluso",
  ].filter(Boolean).join(" · ");

  return (
    <div className={`training-progress${variantClass} is-${phase}`}>
      <span className="training-progress-heading">
        <span className="training-medal">
          {!waiting && (
            <svg
              viewBox="0 0 36 36"
              role="progressbar"
              aria-label={`Formazione di ${displayName}`}
              aria-valuenow={Math.round(progress)}
            >
              <circle className="training-medal-track" cx="18" cy="18" r="16.5" />
              {progress > 0 && (
                <g transform="rotate(-90 18 18)">
                  <circle cx="18" cy="18" r="16.5" pathLength="100" strokeDasharray={`${progress} 100`} strokeLinecap="round" />
                  <circle cx="34.5" cy="18" r="0.8" fill="white" stroke="none" transform={`rotate(${progress * 3.6} 18 18)`} />
                </g>
              )}
            </svg>
          )}
          {logo && <img src={logo.assetPath} alt="" />}
        </span>
        <span className="training-progress-name">
          {!hidden && course && <span>{course}</span>}
          <strong>{title}</strong>
        </span>
        {!waiting && (
          <strong className="training-progress-percent" aria-hidden="true">
            {Math.round(progress)}<span>%</span>
          </strong>
        )}
      </span>
      {waiting && <strong className="training-progress-wait">In attesa di spade</strong>}
      {!hidden && details && <span className="training-progress-details">{details}</span>}
    </div>
  );
}
