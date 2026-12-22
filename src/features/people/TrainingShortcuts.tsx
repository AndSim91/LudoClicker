import { getFormLogo } from "../../content/formLogos";
import type { FormId } from "../../game/types";
import type { TrainingOption } from "./TrainingOptionPicker";

// Le tre specialità stanno affiancate anche nella colonna più stretta.
const VISIBLE_FORMS = 3;

export function TrainingShortcuts({ options, selected, onSelect }: {
  options: readonly TrainingOption[];
  selected: FormId;
  onSelect: (formId: FormId) => void;
}) {
  const visible = options.slice(0, VISIBLE_FORMS);
  const more = options.slice(VISIBLE_FORMS);
  // Mantieni visibile la Forma scelta dal menu, anche quando il nome è lungo.
  const extra = more.findIndex(({ definition }) => definition.id === selected);
  if (extra !== -1) {
    const last = VISIBLE_FORMS - 1;
    [visible[last], more[extra]] = [more[extra], visible[last]];
  }
  return (
    <div className="training-shortcuts" role="group" aria-label="Scegli la Forma">
      {visible.map(({ definition, costLabel }) => {
        const { id, longName, shortName } = definition;
        const logo = <img src={getFormLogo(id).assetPath} alt="" />;
        if (options.length === 1) return <strong key={id}>{logo}{longName}</strong>;
        return (
          <button type="button" key={id} aria-pressed={id === selected} className={definition.branch ? "has-branch" : undefined}
            aria-label={longName} title={`${longName} · ${costLabel}`} onClick={() => onSelect(id)}>
            {logo}
            <span className="shortcut-long">{longName}</span>
            <span className="shortcut-short">{shortName}</span>
          </button>
        );
      })}
      {more.length > 0 && (
        <select aria-label="Altre Forme" title="Altre Forme" value=""
          onChange={(event) => onSelect(event.target.value as FormId)}>
          <option value="" disabled hidden>+{more.length}</option>
          {more.map(({ definition, costLabel }) => (
            <option key={definition.id} value={definition.id}>{definition.longName} · {costLabel}</option>
          ))}
        </select>
      )}
    </div>
  );
}
