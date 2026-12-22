import type { QuickTrainingKind } from "../../game/quickTeacherTraining";
import { coursePrice } from "./courseRows";
import type { QuickTrainingMax } from "./useQuickTrainingPreviews";

export type StartQuickTraining = (kind: QuickTrainingKind, max?: boolean) => void;

export function TrainingMaxButton({ kind, max, onStart, compact }: {
  kind: QuickTrainingKind;
  max: QuickTrainingMax;
  onStart: StartQuickTraining;
  compact?: boolean;
}) {
  const { started, cost } = max;
  const technician = kind === "technician";
  const role = technician ? "Tecnici SIS" : "Istruttori";
  const price = coursePrice(cost);
  const label = started
    ? `Max · ${technician ? "prenota" : "avvia"} ${started} ${started === 1 ? "corso" : "corsi"} ${role} · ${price}`
    : `Max · nessun corso ${role} disponibile con i Fondi attuali`;
  return (
    <button
      type="button"
      className={compact ? "instructor-quick-max" : "course-max"}
      disabled={!started}
      aria-label={label}
      title={started ? `${label}. L’Ufficio formazione sceglie le Forme meno coperte.` : label}
      onClick={() => onStart(kind, true)}
    >
      {compact ? <><strong>Max</strong><span>{started}</span></> : (
        <>
          <strong>MAX ×{started}</strong>
          <span>{price}</span>
        </>
      )}
    </button>
  );
}
