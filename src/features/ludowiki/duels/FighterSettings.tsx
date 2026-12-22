import { Minus, Play, Plus, UserRoundPen } from "lucide-react";
import { FORM_BRANCHES, getFormDefinition } from "../../../content/forms";
import { NUMERIC_FORM_BY_ID } from "../../../game/athleteStats";
import type { BoutSide } from "../../arena/boutChoreography";
import { AthletePortrait } from "../../people/AthletePortrait";
import type { MemberProfile } from "../../people/memberProfile";
import { changeForms, techniques, weaponForms, type DuelFighter } from "./duelFighter";
import { POINTS_TO_WIN } from "./duelPlan";

interface SettingsProps {
  side: BoutSide;
  fighter: DuelFighter;
  profile: MemberProfile;
  onChange: (fighter: DuelFighter) => void;
  onPick: () => void;
  onPreview: () => void;
}

export function FighterSettings({ side, fighter, profile, onChange, onPick, onPreview }: SettingsProps) {
  const { name, weapon, forms, sequence } = fighter;
  const options = techniques(forms);
  const mixed = forms.includes("form-1") && forms.length > 1;
  const menu = (choices: typeof options) => choices.map(option => <option key={option.label}>{option.label}</option>);
  const choices = mixed ? <>
    <optgroup label="Forma 1">{menu(options.filter(option => option.group === "first"))}</optgroup>
    <optgroup label="Altre Forme">{menu(options.filter(option => option.group === "other"))}</optgroup>
    {menu(options.filter(option => !option.group))}
  </> : menu(options);
  const label = `Atleta ${side.toUpperCase()}`;
  return (
    <section className="wiki-fighter" data-side={side} aria-label={label}>
      <button type="button" className="wiki-athlete" onClick={onPick} aria-label={`Cambia atleta ${side.toUpperCase()}, ${name}`}>
        <AthletePortrait profile={profile} />
        <span><small>{label}</small><strong>{name}</strong></span>
        <UserRoundPen size={18} aria-hidden="true" />
      </button>
      <label>Arma
        <select value={weapon} onChange={event => onChange(changeForms(fighter, FORM_BRANCHES[event.target.selectedIndex], forms))}>
          {FORM_BRANCHES.map(branch => <option key={branch}>{branch}</option>)}
        </select>
      </label>
      <div>
        Forme portate
        <div className="wiki-forms" role="group" aria-label="Forme portate">
          {weaponForms(weapon).map(id => {
            const active = forms.includes(id);
            const title = getFormDefinition(id)?.longName;
            return (
              <button type="button" key={id} title={title} aria-label={title} aria-pressed={active}
                disabled={active && forms.length === 1}
                onClick={() => onChange(changeForms(fighter, weapon, active ? forms.filter(form => form !== id) : [...forms, id]))}>
                {NUMERIC_FORM_BY_ID[id]}
              </button>
            );
          })}
        </div>
      </div>
      <div className="wiki-techniques">
        {sequence.length === 1 ? "Tecnica decisiva" : "Tecniche in ordine"}
        {sequence.map((technique, i) => (
          <div key={i}>
            <select aria-label={i ? `Tecnica decisiva ${i + 1}` : "Tecnica decisiva"} value={technique}
              onChange={event => onChange({ ...fighter, sequence: sequence.map((old, n) => n === i ? event.target.value : old) })}>
              <option value="">Casuale a ogni assalto</option>
              {choices}
            </select>
            {i === 0 && sequence.length < POINTS_TO_WIN &&
              <button type="button" aria-label="Aggiungi tecnica" title="Aggiungi tecnica"
                onClick={() => onChange({ ...fighter, sequence: [...sequence, ""] })}><Plus size={16} /></button>}
            {i > 0 && <button type="button" aria-label={`Rimuovi tecnica ${i + 1}`} title="Rimuovi tecnica"
              onClick={() => onChange({ ...fighter, sequence: sequence.filter((_, n) => n !== i) })}><Minus size={16} /></button>}
          </div>
        ))}
      </div>
      <button type="button" className="wiki-preview" onClick={onPreview}>
        <Play size={14} aria-hidden="true" /> {sequence.length > 1 ? "Prova sequenza" : "Prova colpo"}
      </button>
    </section>
  );
}
