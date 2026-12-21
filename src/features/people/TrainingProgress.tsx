import { ProgressBar } from "../../components/common/ProgressBar";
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
        {logo && <img src={logo.assetPath} alt="" />}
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
      {waiting ? (
        <strong className="training-progress-wait">In attesa di spade</strong>
      ) : (
        <span className="training-progress-meter">
          <ProgressBar
            className="training-progress-bar"
            label={`Formazione di ${displayName}`}
            value={progress}
            durationMs={training.completesAt - training.startedAt}
          />
        </span>
      )}
      {!hidden && details && <span>{details}</span>}
    </div>
  );
}
