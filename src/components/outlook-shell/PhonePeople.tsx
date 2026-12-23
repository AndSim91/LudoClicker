import { Mail, UsersRound } from "lucide-react";
import { useState } from "react";
import { PhoneTitleDialog } from "./PhoneTitleDialog";
import { formatCompactNumber, formatExactNumber } from "./resourceFormatting";

export function PhonePeople({ members, contacts, onOpenMembers, onOpenContacts }: {
  members: number;
  contacts: number;
  onOpenMembers?: () => void;
  onOpenContacts?: () => void;
}) {
  const [open, setOpen] = useState(false);
  const counters = [
    { label: "Iscritti attivi", value: members, Icon: UsersRound, action: onOpenMembers },
    { label: "Contatti in attesa di email", value: contacts, Icon: Mail, action: onOpenContacts },
  ];

  return (
    <>
      <button type="button" className="phone-people" aria-haspopup="dialog" aria-expanded={open}
        data-tutorial-region="contacts-counter" onClick={() => setOpen(true)}
        aria-label={counters.map(({ label, value }) => `${label}: ${formatExactNumber(value)}`).join(", ")}>
        {counters.map(({ label, value, Icon }) => (
          <span key={label} data-large={value >= 10_000 || undefined}>
            <Icon size={15} aria-hidden="true" />{formatCompactNumber(value)}
          </span>
        ))}
      </button>
      {open && (
        <PhoneTitleDialog className="phone-people-menu" label="Iscritti e contatti"
          title="Iscritti e contatti" onClose={() => setOpen(false)}>
          {counters.map(({ label, value, Icon, action }) => (
            <button type="button" key={label} disabled={!action} onClick={() => { setOpen(false); action?.(); }}>
              <Icon size={17} aria-hidden="true" />{label}<b>{formatExactNumber(value)}</b>
            </button>
          ))}
        </PhoneTitleDialog>
      )}
    </>
  );
}
