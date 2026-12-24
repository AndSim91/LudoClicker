import { BookOpen, ChevronRight, Flag, Gift, Megaphone, Pencil, Wrench } from "lucide-react";
import { useId } from "react";
import { ProgressBar } from "../../components/common/ProgressBar";
import { formatExactNumber } from "../../components/outlook-shell/resourceFormatting";
import { getCollaboratorMasteryProgress } from "../../content/mastery";
import type { Collaborator, CollaboratorMasteryRole, Contact, GameState } from "../../game/types";
import { CollaboratorAvatar } from "./CollaboratorAvatar";
import { PersonName } from "./PersonPresentation";

const icons = { writing: Pencil, events: Flag, equipment: Wrench, instructor: BookOpen, gadget: Gift };

export function PhoneSectorIcon({ role, social }: { role: CollaboratorMasteryRole; social: boolean }) {
  const Icon = role === "writing" && social ? Megaphone : icons[role];
  return <Icon aria-hidden="true" />;
}

export function PhoneSectorMember({ role, collaborator, contact, owned, showEmail, onOpen }: {
  role: CollaboratorMasteryRole;
  collaborator: Collaborator;
  contact?: Contact;
  owned: GameState["appearancePurchases"];
  showEmail: boolean;
  onOpen: () => void;
}) {
  const mastery = getCollaboratorMasteryProgress(collaborator.mastery?.[role]);
  const descriptionId = useId();
  return (
    <button type="button" className="phone-sector-member" onClick={onOpen}
      aria-describedby={descriptionId}
      aria-label={`Apri dettagli di ${collaborator.displayName}`}>
      <CollaboratorAvatar collaborator={collaborator} contact={contact} owned={owned} />
      <span className="phone-sector-member-copy">
        <PersonName displayName={collaborator.displayName} rarity={collaborator.rarity}
          secretLegendary={Boolean(contact?.secretLegendaryId)} />
        {showEmail && contact && <small>{contact.email}</small>}
        <span id={descriptionId}>{mastery.definition.name}<span>{formatExactNumber(mastery.currentXp)} XP</span></span>
        <ProgressBar ariaHidden value={mastery.progress} />
      </span>
      <ChevronRight size={17} aria-hidden="true" />
    </button>
  );
}
