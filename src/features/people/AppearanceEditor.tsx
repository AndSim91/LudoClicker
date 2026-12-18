import { useEffect, useRef, useState } from "react";
import { BLADE_NAMES, HAIR, TUNIC_NAMES, TUNICS, bladeOptions, type HairStyle } from "../../content/athleteLooks";
import { canChooseColors, type ApplyAppearance, type AthleteAppearance } from "../../game/athleteAppearance";
import type { Contact } from "../../game/types";
import { FORM_MOTION } from "./athleteMotion";
import { memberProfile, type MemberProfile } from "./memberProfile";
import { PresentationFigure } from "./PresentationFigure";
import { ease, playScene } from "./sceneMotion";
import { useOnScreen } from "./useOnScreen";
import "../../styles/appearance-editor.css";

interface EditorProps {
  contact: Contact;
  student: Pick<Contact, "forms" | "training" | "formBranchPreferences">;
  onApply: ApplyAppearance;
  onClose: () => void;
  navigation?: { index: number; count: number; move: (step: number) => void };
}

function Preview({ profile }: { profile: MemberProfile }) {
  const [ref, visible] = useOnScreen();
  const [time, setTime] = useState(0);
  const progress = useRef({ time: 0 });
  useEffect(() => playScene(visible, progress.current, setTime, 1), [visible]);
  const breath = Math.sin(time * Math.PI * 1000 / FORM_MOTION[profile.form].guard.ms);
  return (
    <div className="look-preview" ref={ref} aria-hidden="true">
      <div className="look-beam" />
      <div className="look-stage" />
      <svg viewBox="-29 66 66 90" preserveAspectRatio="xMidYMax meet">
        <PresentationFigure profile={profile} lift={1 - .026 * breath ** 2}
          light={ease(0, .45, time)} />
      </svg>
    </div>
  );
}

function Palette<T extends string>({ label, colors, names, current, onChoose, locked }: {
  label: string;
  colors: readonly T[];
  names: Record<T, string>;
  current: string;
  onChoose: (color: T) => void;
  locked?: { name: string; color: string };
}) {
  const selected = colors.find(color => color === current);
  return (
    <div className="look-field">
      <span>{label} <b>{locked?.name ?? (selected && names[selected])}</b></span>
      <div className="look-colors" role="group" aria-label={label}>
        {locked ? (
          <button type="button" disabled aria-label={`${label} ${locked.name}`}>
            <i aria-hidden="true" style={{ backgroundColor: locked.color }} />
          </button>
        ) : colors.map(color => (
          <button type="button" key={color}
            aria-label={`${label} ${names[color]}`} title={names[color]}
            aria-pressed={color === current} onClick={() => onChoose(color)}>
            <i aria-hidden="true" style={{ backgroundColor: color }}>{color === current && "✓"}</i>
          </button>
        ))}
      </div>
    </div>
  );
}

// I colori ordinati come nel selettore, senza cambiare l'assegnazione delle divise.
const [green, red, yellow, orange, blue] = TUNICS;
const tunics = [orange, yellow, green, blue, red];

function AppearanceForm({ contact, student, onApply, onClose, navigation }: EditorProps) {
  const [draft, setDraft] = useState<AthleteAppearance>(contact.appearance ?? {});
  const [saved, setSaved] = useState(false);
  const unlocked = canChooseColors(student.forms);
  const original = memberProfile({ ...contact, appearance: undefined }, student);
  const profile = memberProfile({ ...contact, appearance: draft }, student);
  const blades = bladeOptions(contact.secretLegendaryId ? "secret-legendary" : contact.rarity);
  const changed = draft.hair !== contact.appearance?.hair || draft.tunic !== contact.appearance?.tunic
    || draft.blade !== contact.appearance?.blade;

  function edit(next: AthleteAppearance) {
    setSaved(false);
    setDraft(next);
  }

  function apply() {
    onApply(contact.id, unlocked ? draft : { hair: draft.hair });
    if (navigation) setSaved(true);
    else onClose();
  }

  return (
    <>
      <Preview profile={profile} />
      <div className="look-detail">
        <div className="look-options">
          <label>Taglio di capelli
            <select value={profile.hair} onChange={event => {
              const hair = event.target.value as HairStyle;
              edit({ ...draft, hair: hair === original.hair ? undefined : hair });
            }}>
              {Object.entries(HAIR[profile.gender]).map(([id, name]) => <option key={id} value={id}>{name}</option>)}
            </select>
          </label>
          <Palette label="Sottotunica" colors={tunics} names={TUNIC_NAMES} current={profile.uniform}
            locked={unlocked ? undefined : { name: profile.uniform === "novice" ? "Assente" : "Tortora", color: "#988878" }}
            onChoose={tunic => edit({ ...draft, tunic: tunic === original.uniform ? undefined : tunic })} />
          <Palette label="Lama" colors={blades} names={BLADE_NAMES} current={profile.saber}
            locked={unlocked ? undefined : { name: BLADE_NAMES[profile.saber], color: profile.saber }}
            onChoose={blade => edit({ ...draft, blade: blade === original.saber ? undefined : blade })} />
        </div>
        {!unlocked && <p>Puoi scegliere i colori dopo aver superato il Corso Y.</p>}
        <div className="look-submit">
          <button type="button" onClick={() => edit({})}><span aria-hidden="true">↺ </span>Ripristina aspetto</button>
          <span role="status">{saved && !changed ? "Aspetto aggiornato" : ""}</span>
          <button type="button" disabled={!changed} onClick={apply}>Applica</button>
        </div>
      </div>
    </>
  );
}

export function AppearanceEditor(props: EditorProps) {
  const { contact, student, onClose, navigation } = props;
  const { gender, uniform, form } = memberProfile(contact, student);
  const female = gender === "female";
  const grade = uniform === "novice" ? (female ? "Novizia" : "Novizio")
    : uniform === "initiate" ? (female ? "Iniziata" : "Iniziato") : (female ? "Accademica" : "Accademico");

  return (
    <section className="member-look" aria-label="Personalizzazione preferiti">
      <div className="look-identity">
        <div aria-live="polite">
          <small>★ Preferiti</small>
          <h3 id="member-look-title">{contact.firstName} {contact.lastName}</h3>
          <p>{female ? "Donna" : "Uomo"} · {grade} · Forma {form}</p>
        </div>
        {navigation && (
          <div className="look-switch">
            <button type="button" aria-label="Preferito precedente" disabled={navigation.count < 2}
              onClick={() => navigation.move(-1)}>‹</button>
            <span>{navigation.index + 1} / {navigation.count}</span>
            <button type="button" aria-label="Preferito successivo" disabled={navigation.count < 2}
              onClick={() => navigation.move(1)}>›</button>
          </div>
        )}
        <button type="button" aria-label="Chiudi personalizzazione" onClick={onClose}>×</button>
      </div>
      <AppearanceForm key={contact.id} {...props} />
    </section>
  );
}
