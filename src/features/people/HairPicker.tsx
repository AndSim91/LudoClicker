import { Check, ChevronDown, X } from "lucide-react";
import { useState } from "react";
import { HAIR, type HairStyle } from "../../content/athleteLooks";
import { AthletePortrait } from "./AthletePortrait";
import { MemberDialog } from "./MemberDialog";
import type { MemberProfile } from "./memberProfile";

export function HairPicker({ profile, available, onChoose }: {
  profile: MemberProfile;
  available: HairStyle[];
  onChoose: (hair: HairStyle) => void;
}) {
  const [open, setOpen] = useState(false);
  const names: Partial<Record<HairStyle, string>> = HAIR[profile.gender];
  return (
    <div className="look-field">
      <span>Taglio di capelli</span>
      <button type="button" className="look-cut" aria-haspopup="dialog"
        aria-label={`Taglio di capelli · ${names[profile.hair]}`} onClick={() => setOpen(true)}>
        <AthletePortrait profile={profile} />
        {names[profile.hair]}
        <ChevronDown size={16} aria-hidden="true" />
      </button>
      {open && (
        <MemberDialog title="hair-picker-title" onClose={() => setOpen(false)}>
          <div className="hair-picker">
            <header>
              <h2 id="hair-picker-title">Taglio di capelli</h2>
              <button type="button" aria-label="Chiudi selezione taglio" onClick={() => setOpen(false)}>
                <X size={18} />
              </button>
            </header>
            <div className="hair-options">
              {available.map(hair => (
                <button type="button" key={hair} aria-pressed={hair === profile.hair}
                  onClick={() => { onChoose(hair); setOpen(false); }}>
                  <AthletePortrait profile={{ ...profile, hair }} />
                  {names[hair]}
                  {hair === profile.hair && <Check size={17} aria-hidden="true" />}
                </button>
              ))}
            </div>
          </div>
        </MemberDialog>
      )}
    </div>
  );
}
