import { X } from "lucide-react";
import { useLayoutEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { AUTOMATIC_MAX_LEVEL } from "../../game/collaboratorManagement";
import type { CollaboratorMasteryRole } from "../../game/types";
import { usePhoneBack } from "../../shared/usePhoneBack";

type Sector = {
  role: CollaboratorMasteryRole;
  label: string;
  level: number;
  people: number;
};

const levels = Array.from({ length: AUTOMATIC_MAX_LEVEL + 1 }, (_, level) => level);

export function AssignmentLevelsDialog({ sectors, initial, onChange, onClose }: {
  sectors: Sector[];
  initial: CollaboratorMasteryRole;
  onChange: (role: CollaboratorMasteryRole, level: number) => void;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const selected = useRef<HTMLInputElement>(null);
  const active = sectors.filter(sector => sector.level > 0).length;
  usePhoneBack(true, onClose);
  useLayoutEffect(() => {
    const element = dialog.current!;
    if (element.showModal) element.showModal();
    else element.setAttribute("open", "");
    selected.current?.focus();
    return () => element.close?.();
  }, []);

  return createPortal(
    <dialog ref={dialog} className="assignment-dialog" aria-labelledby="assignment-dialog-title"
      onCancel={event => { event.preventDefault(); onClose(); }}
      onClick={event => { if (event.currentTarget === event.target) onClose(); }}>
      <div>
        <header>
          <h2 id="assignment-dialog-title">Livelli dei settori</h2>
          <button type="button" aria-label="Chiudi livelli" onClick={onClose}><X size={20} /></button>
        </header>
        <p>Più alto è il livello, più collaboratori riceve il settore. Le modifiche si applicano subito.</p>
        {sectors.map(({ role, label, level, people }) => (
          <fieldset key={role}>
            <legend>{label} <small>{people} {people === 1 ? "assegnato" : "assegnati"}</small></legend>
            <div>
              {levels.map(value => (
                <label key={value}>
                  <input type="radio" name={role} value={value}
                    ref={role === initial && value === level ? selected : undefined}
                    aria-label={`${label}: livello ${value}`}
                    disabled={value === 0 && level > 0 && active === 1}
                    checked={level === value} onChange={() => onChange(role, value)} />
                  <span>{value}</span>
                </label>
              ))}
            </div>
          </fieldset>
        ))}
        <footer>
          <small>Lascia almeno un settore sopra lo zero.</small>
          <button type="button" onClick={onClose}>Fatto</button>
        </footer>
      </div>
    </dialog>,
    document.body,
  );
}
