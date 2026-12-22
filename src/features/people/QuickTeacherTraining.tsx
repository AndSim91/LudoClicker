import { getFormDefinition } from "../../content/forms";
import type { QuickTrainingKind } from "../../game/quickTeacherTraining";
import { coursePrice } from "./courseRows";
import { TrainingMaxButton, type StartQuickTraining } from "./TrainingMaxButton";
import type { QuickTrainingPlan } from "./useQuickTrainingPreviews";

export function QuickTeacherTraining({ kind, plan, onStart, activity, blocked }: {
  kind: QuickTrainingKind;
  plan: QuickTrainingPlan;
  onStart: StartQuickTraining;
  activity?: string;
  blocked: boolean;
}) {
  const { next, max } = plan;
  const form = next && getFormDefinition(next.formId);
  const price = next?.cost ? coursePrice(next.cost) : "Gratis";
  return (
    <>
      {next && form ? (
        <button
          type="button" className="course-action"
          disabled={!next.affordable}
          title={`${next.action} · ${form.longName} · ${price}`}
          data-tutorial-region={kind === "instructor" && !next.cost ? "instructor-course" : undefined}
          onClick={() => onStart(kind)}
        >
          <span>{next.action} <b>{form.shortName}</b></span>
          <span className="course-price">{!next.affordable && blocked ? "Debito scaduto" : price}</span>
        </button>
      ) : (
        <span className="course-status" role="status">{activity || "Nessun corso"}</span>
      )}
      <TrainingMaxButton kind={kind} max={max} onStart={onStart} />
    </>
  );
}
