import { useState } from "react";
import { BLADE_NAMES, HAIR, TUNIC_NAMES, type HairStyle, type Tunic } from "../../content/athleteLooks";
import { unlockedItem } from "../../game/appearanceShop";
import { canChooseColors, resolveBladeChoice, type ApplyAppearance, type AthleteAppearance } from "../../game/athleteAppearance";
import { motionReduced } from "../../shared/motion";
import type { Contact } from "../../game/types";
import { memberProfile } from "./memberProfile";
import { subtunicColor } from "./athleteUniform";
import { AppearancePreview } from "./AppearancePreview";
import { AppearanceSwatch } from "./AppearanceSwatch";
import { HairPicker } from "./HairPicker";
import { HiltPicker } from "./HiltPicker";
import { useAppearancePurchases } from "./appearanceStore";
import "../../styles/appearance-editor.css";

interface EditorProps {
  contact: Contact;
  student: Pick<Contact, "forms" | "training" | "formBranchPreferences">;
  onApply: ApplyAppearance;
  onClose: () => void;
  navigation?: { index: number; count: number; move: (step: number) => void };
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
            <AppearanceSwatch color={locked.color} />
          </button>
        ) : colors.map(color => (
          <button type="button" key={color}
            aria-label={`${label} ${names[color]}`} title={names[color]}
            aria-pressed={color === current} onClick={() => onChoose(color)}>
            <AppearanceSwatch color={color} selected={color === current} />
          </button>
        ))}
      </div>
    </div>
  );
}

function AppearanceForm({ contact, student, onApply, onClose, navigation }: EditorProps) {
  const [draft, setDraft] = useState<AthleteAppearance>(contact.appearance ?? {});
  const [saved, setSaved] = useState(false);
  const [reaction, setReaction] = useState<ReturnType<typeof resolveBladeChoice>>();
  const unlocked = canChooseColors(student.forms);
  const owned = useAppearancePurchases();
  const original = memberProfile({ ...contact, appearance: undefined }, student, "presentation", owned);
  const profile = memberProfile({ ...contact, appearance: draft }, student, "presentation", owned);
  // Ritornare alla dotazione originale non richiede alcun acquisto.
  const available = (field: keyof AthleteAppearance, value: string, base: string) =>
    value === base || unlockedItem(owned, field, value);
  const cuts = (Object.keys(HAIR[profile.gender]) as HairStyle[]).filter(id => available("hair", id, original.hair));
  const tunics = (Object.keys(TUNIC_NAMES) as Tunic[]).filter(color => available("tunic", color, original.uniform));
  const blades = Object.keys(BLADE_NAMES).filter(color => available("blade", color, original.saber));
  const changed = draft.hair !== contact.appearance?.hair || draft.tunic !== contact.appearance?.tunic
    || draft.blade !== contact.appearance?.blade || draft.hilt !== contact.appearance?.hilt;

  function edit(next: AthleteAppearance) {
    setSaved(false);
    setDraft(next);
  }

  function finish() {
    setReaction(undefined);
    if (navigation) setSaved(true);
    else onClose();
  }

  function apply() {
    const appearance = unlocked ? draft : { hair: draft.hair };
    const choice = resolveBladeChoice(contact, appearance);
    onApply(contact.id, appearance);
    if (choice && !motionReduced()) {
      setReaction(choice);
      return;
    }
    if (choice) setDraft(choice.appearance);
    finish();
  }

  return (
    <>
      <AppearancePreview profile={profile} reaction={reaction && {
        kind: reaction.kind, onIgnite: () => setDraft(reaction.appearance), onFinish: finish,
      }} />
      <div className="look-detail" inert={!!reaction}>
        <div className="look-options">
          <HairPicker profile={profile} available={cuts}
            onChoose={hair => edit({ ...draft, hair: hair === original.hair ? undefined : hair })} />
          <Palette label="Sottotunica" colors={tunics} names={TUNIC_NAMES} current={profile.uniform}
            locked={unlocked ? undefined : { name: profile.uniform === "novice" ? "Assente" : "Tortora",
              color: subtunicColor(profile.uniform) ?? "#988878" }}
            onChoose={tunic => edit({ ...draft, tunic: tunic === original.uniform ? undefined : tunic })} />
          <Palette label="Lama" colors={blades} names={BLADE_NAMES} current={profile.saber}
            locked={unlocked ? undefined : { name: BLADE_NAMES[profile.saber], color: profile.saber }}
            onChoose={blade => edit({ ...draft, blade: blade === original.saber ? undefined : blade })} />
          <HiltPicker current={profile.hilt} color={profile.saber} owned={owned} unlocked={unlocked}
            onChoose={hilt => edit({ ...draft, hilt })} />
        </div>
        {!unlocked && <p>Puoi scegliere i colori e l’elsa dopo aver superato il Corso Y.</p>}
        <div className="look-submit">
          <button type="button" onClick={() => edit({})}><span aria-hidden="true">↺ </span>Ripristina aspetto</button>
          <span role="status">{saved && !changed ? "Aspetto aggiornato" : ""}</span>
          <button type="button" disabled={!changed || !!reaction} onClick={apply}>Applica</button>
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
