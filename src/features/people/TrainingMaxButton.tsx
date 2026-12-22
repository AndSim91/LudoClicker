import type { QuickTrainingKind } from "../../game/quickTeacherTraining";
import { coursePrice } from "./courseRows";
import type { QuickTrainingMax } from "./useQuickTrainingPreviews";

export type StartQuickTraining = (kind: QuickTrainingKind, max?: boolean) => void;

export function TrainingMaxButton({ kind, max, onStart }: {
  kind: QuickTrainingKind;
  max: QuickTrainingMax;
  onStart: StartQuickTraining;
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
      className="course-max"
      disabled={!started}
      aria-label={label}
      title={started ? `${label}. L’Ufficio formazione sceglie le Forme meno coperte.` : label}
      onClick={() => onStart(kind, true)}
    >
      <strong>MAX ×{started}</strong>
      {started > 0 && <span className="course-price">{price}</span>}
    </button>
  );
}
