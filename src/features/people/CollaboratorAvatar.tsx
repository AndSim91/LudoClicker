import type { Collaborator, Contact } from "../../game/types";
import { getRarityClassName } from "../../shared/rarityPresentation";
import { ContactPortrait } from "./ContactPortrait";

export function CollaboratorAvatar({ collaborator, contact, owned }: {
  collaborator: Collaborator;
  contact?: Contact;
  owned?: readonly string[];
}) {
  const rarity = getRarityClassName(collaborator.rarity, Boolean(contact?.secretLegendaryId));
  const identity = contact ?? {
    id: collaborator.contactId,
    firstName: collaborator.displayName.split(" ")[0],
    specialProfileId: collaborator.specialProfileId,
    rarity: collaborator.rarity,
    forms: collaborator.forms,
  };
  return (
    <span className={`person-avatar ${rarity}`} aria-hidden="true">
      <ContactPortrait contact={identity} student={collaborator} owned={owned} />
    </span>
  );
}
