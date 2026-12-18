import { useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { BLADE_NAMES, HAIR, TUNIC_NAMES, bladeOptions, type HairStyle, type Tunic } from "../../content/athleteLooks";
import { canChooseColors, type ApplyAppearance, type AthleteAppearance } from "../../game/athleteAppearance";
import type { Contact } from "../../game/types";
import { PresentationFigure } from "./PresentationFigure";
import { memberProfile } from "./memberProfile";
import "../../styles/member-portrait.css";

interface PortraitProps {
  contact: Contact;
  student: Pick<Contact, "forms" | "training" | "formBranchPreferences">;
  onApply?: ApplyAppearance;
}

function AppearanceEditor({ contact, student, onApply, onClose }: PortraitProps & { onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [draft, setDraft] = useState<AthleteAppearance>(contact.appearance ?? {});
  const unlocked = canChooseColors(student.forms);
  const profile = memberProfile({ ...contact, appearance: draft }, student);
  const blades = bladeOptions(contact.secretLegendaryId ? "secret-legendary" : contact.rarity);
  useLayoutEffect(() => {
    const dialog = ref.current!;
    if (dialog.showModal) dialog.showModal();
    else dialog.setAttribute("open", "");
    return () => dialog.close?.();
  }, []);

  function apply() {
    onApply?.(contact.id, unlocked ? draft : { hair: draft.hair });
    onClose();
  }

  return createPortal(
    <dialog className="member-look" ref={ref} aria-labelledby="member-look-title"
      onCancel={event => { event.preventDefault(); onClose(); }}
      onClick={event => { if (event.target === event.currentTarget) onClose(); }}>
      <div>
        <header>
          <strong>★ Preferiti</strong>
          <button type="button" onClick={onClose} aria-label="Chiudi personalizzazione">×</button>
        </header>
        <div className="member-look-body">
          <svg viewBox="-25 68 64 88" aria-hidden="true">
            <PresentationFigure profile={profile} />
          </svg>
          <section>
            <h2 id="member-look-title">{contact.firstName} {contact.lastName}</h2>
            <p>{profile.gender === "female" ? "Donna" : "Uomo"} · Forma {profile.form}</p>
            <label>Taglio di capelli
              <select value={profile.hair} onChange={event => setDraft({ ...draft, hair: event.target.value as HairStyle })}>
                {Object.entries(HAIR[profile.gender]).map(([id, name]) => <option key={id} value={id}>{name}</option>)}
              </select>
            </label>
            <label>Sottotunica
              <select disabled={!unlocked} value={profile.uniform}
                onChange={event => setDraft({ ...draft, tunic: event.target.value as Tunic })}>
                {unlocked ? Object.entries(TUNIC_NAMES).map(([id, name]) => <option key={id} value={id}>{name}</option>)
                  : <option value={profile.uniform}>{profile.uniform === "novice" ? "Assente" : "Tortora"}</option>}
              </select>
            </label>
            <label>Lama
              <select disabled={!unlocked} value={profile.saber}
                onChange={event => setDraft({ ...draft, blade: event.target.value })}>
                {blades.map(id => <option key={id} value={id}>{BLADE_NAMES[id]}</option>)}
              </select>
            </label>
            {!unlocked && <p>Puoi scegliere i colori dopo aver superato il Corso Y.</p>}
          </section>
        </div>
        <footer>
          <button type="button" onClick={() => setDraft({})}>Ripristina aspetto</button>
          <button type="button" className="primary" onClick={apply}>Applica</button>
        </footer>
      </div>
    </dialog>,
    document.body,
  );
}

export function MemberPortrait(props: PortraitProps) {
  const { contact, student, onApply } = props;
  const [editing, setEditing] = useState(false);
  const title = `Personalizza ${contact.firstName} ${contact.lastName}`;
  const image = (
    <svg viewBox="-15.5 78 31 33" aria-hidden="true">
      <PresentationFigure profile={memberProfile(contact, student)} portrait />
    </svg>
  );
  if (!contact.favorite || !onApply) return <span className="member-portrait">{image}</span>;
  return (
    <>
      <button type="button" className="member-portrait" title={title} aria-label={title} aria-haspopup="dialog"
        onClick={() => setEditing(true)}>
        {image}<span aria-hidden="true">★</span>
      </button>
      {editing && <AppearanceEditor {...props} onClose={() => setEditing(false)} />}
    </>
  );
}
