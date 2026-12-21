import { useState } from "react";
import type { ApplyAppearance } from "../../game/athleteAppearance";
import type { Contact } from "../../game/types";
import { AppearanceEditor } from "./AppearanceEditor";
import { useAppearancePurchases } from "./appearanceStore";
import { MemberDialog } from "./MemberDialog";
import { ContactPortrait } from "./ContactPortrait";

export function MemberPortrait({ contact, student, onApply, onEdit, selected }: {
  contact: Contact;
  student: Pick<Contact, "forms" | "training" | "formBranchPreferences">;
  onApply?: ApplyAppearance;
  onEdit?: () => void;
  selected?: boolean;
}) {
  const [editing, setEditing] = useState(false);
  const owned = useAppearancePurchases();
  const title = `Personalizza ${contact.firstName} ${contact.lastName}`;
  const image = <ContactPortrait contact={contact} student={student} owned={owned} />;
  if (!contact.favorite || !onApply) return <span className="member-portrait">{image}</span>;
  return (
    <>
      <button type="button" className="member-portrait" title={title} aria-label={title}
        aria-haspopup={onEdit ? undefined : "dialog"} aria-current={selected}
        onClick={onEdit ?? (() => setEditing(true))}>
        {image}<span aria-hidden="true">★</span>
      </button>
      {editing && (
        <MemberDialog title="member-look-title" onClose={() => setEditing(false)}>
          <AppearanceEditor contact={contact} student={student} onApply={onApply} onClose={() => setEditing(false)} />
        </MemberDialog>
      )}
    </>
  );
}
