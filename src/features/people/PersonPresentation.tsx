import { getFormLogo } from "../../content/formLogos";
import {
  getFormDefinition,
  getVisibleForms,
  type FormDefinition,
} from "../../content/forms";
import { isCourseXUnlocked } from "../../content/upgrades";
import { useOptionalGameState } from "../../game/GameStateContext";
import type { FormId, PersonRarity } from "../../game/types";
import { getRarityClassName } from "../../shared/rarityPresentation";
import { getTrainingStageLabel } from "./peoplePresentation";

export function FormLogoStrip({
  forms,
  instructorForms = [],
  technicianForms = [],
  eLearningForms = [],
  showLabels = true,
  className = "",
  counts,
  highlight,
}: {
  forms: FormId[];
  instructorForms?: readonly FormId[];
  technicianForms?: readonly FormId[];
  /** Forme abilitate con l'e-Learning: pallino a metà (C1, 10/10). */
  eLearningForms?: readonly FormId[];
  showLabels?: boolean;
  className?: string;
  /** Copertura didattica: quanti Istruttori (e Tecnici, se c'è la SIS) per Forma. */
  counts?: { instructor: ReadonlyMap<FormId, number>; technician?: ReadonlyMap<FormId, number> };
  /** Ufficio formazione: le Forme che i due pulsanti sceglierebbero adesso. */
  highlight?: { instructor?: FormId; technician?: FormId };
}) {
  const state = useOptionalGameState();
  const visibleForms = getVisibleForms(
    forms,
    state ? isCourseXUnlocked(state.upgrades) : true,
  );
  const entries = visibleForms.map((formId) => {
    const definition = getFormDefinition(formId);
    const logo = getFormLogo(formId);
    return {
      formId,
      longName: definition?.longName ?? formId,
      shortName: definition?.shortName ?? formId,
      logo,
      instructorCertified: instructorForms.includes(formId),
      technicianCertified: technicianForms.includes(formId),
      eLearning: eLearningForms.includes(formId) && !technicianForms.includes(formId),
    };
  });

  return (
    <div
      className={`form-logo-strip${className ? ` ${className}` : ""}`}
      aria-label={entries.length > 0
        ? `Forme conosciute: ${entries.map(({ longName }) => longName).join(", ")}`
        : "Forme conosciute: nessuna"}
    >
      {entries.length === 0 ? (
        <span className="form-logo-empty">Nessuna forma completata</span>
      ) : entries.map(({ formId, longName, shortName, logo, instructorCertified, technicianCertified, eLearning }) => (
        <span
          className={`form-logo-item ${showLabels ? "" : "compact"} ${logo.source === "generated" ? "generated" : ""} ${instructorCertified ? "instructor-certified" : ""} ${technicianCertified ? "technician-certified" : ""}${highlight?.instructor === formId ? " is-next-instructor" : ""}${highlight?.technician === formId ? " is-next-technician" : ""}`}
          key={formId}
          /* Outlook shows the coverage as tags with the short name (06/10). */
          data-short-name={shortName}
          title={`${longName}${technicianCertified
            ? " · Qualifica da Tecnico"
            : eLearning
              ? " · Attestato da istruttore (e-Learning) · in attesa di un Tecnico"
              : instructorCertified
                ? " · Attestato da istruttore"
                : ""}`}
        >
          <span className="form-logo-mark">
            <img
              src={logo.assetPath}
              alt={`${longName} — emblema ${logo.source === "official" ? "ufficiale" : "generato"}`}
            />
            {technicianCertified || instructorCertified ? (
              <span
                className={`form-instructor-crown${technicianCertified ? " is-technician" : eLearning ? " is-elearning" : ""}`}
                aria-hidden="true"
              >♛</span>
            ) : null}
          </span>
          {showLabels ? <span>{shortName}</span> : null}
          {counts ? (
            <span
              className="form-logo-count"
              title={`${counts.instructor.get(formId) ?? 0} Istruttori${counts.technician ? ` · ${counts.technician.get(formId) ?? 0} Tecnici` : ""}`}
            >
              <span className="is-instructor">{counts.instructor.get(formId) ?? 0}</span>
              {counts.technician ? (
                <>
                  <span aria-hidden="true">·</span>
                  <span className={`is-technician${counts.technician.get(formId) ? "" : " is-zero"}`}>
                    {counts.technician.get(formId) ?? 0}
                  </span>
                </>
              ) : null}
            </span>
          ) : null}
        </span>
      ))}
    </div>
  );
}

export function PersonName({
  displayName,
  rarity,
  label,
  secretLegendary = false,
}: {
  displayName: string;
  rarity: PersonRarity;
  label?: string;
  secretLegendary?: boolean;
}) {
  return (
    <strong className={`rarity-name ${getRarityClassName(rarity, secretLegendary)}`} data-label={label}>
      {displayName}
    </strong>
  );
}

export function TrainingFormPreview({ definition }: { definition: FormDefinition }) {
  const logo = getFormLogo(definition.id);
  return (
    <div className="training-form-preview">
      <img
        src={logo.assetPath}
        alt={`${definition.longName} — emblema ${logo.source === "official" ? "ufficiale" : "generato"}`}
      />
      <span>
        <strong>{definition.longName}</strong>
        <small>{getTrainingStageLabel(definition)}</small>
      </span>
    </div>
  );
}
