import { memo } from "react";
import type { Collaborator, Contact } from "../../game/types";
import { getRarityClassName } from "../../shared/rarityPresentation";
import { specialty } from "./athleteEquipment";
import { ContactPortrait } from "./ContactPortrait";
import { memberProfile } from "./memberProfile";
import { PresentationFigure } from "./PresentationFigure";

export const CollaboratorAvatar = memo(function CollaboratorAvatar({ collaborator, contact, owned, fullLength = false }: {
  collaborator: Collaborator;
  contact?: Contact;
  owned?: readonly string[];
  fullLength?: boolean;
}) {
  const identity = contact ?? {
    id: collaborator.contactId,
    firstName: collaborator.displayName.split(" ")[0],
    specialProfileId: collaborator.specialProfileId,
    rarity: collaborator.rarity,
    forms: collaborator.forms,
  };
  if (fullLength) {
    const profile = memberProfile(identity, collaborator, "presentation", owned);
    // L'anello dell'arena è all'85% dell'inquadratura, sotto i piedi (y = 150).
    return (
      <svg viewBox="-50 74 100 89" aria-hidden="true">
        <PresentationFigure profile={profile} weapon="specialty" lift={specialty(profile.branch) ? 1 : .76} />
      </svg>
    );
  }
  const rarity = getRarityClassName(collaborator.rarity, Boolean(contact?.secretLegendaryId));
  return (
    <span className={`person-avatar ${rarity}`} aria-hidden="true">
      <ContactPortrait contact={identity} student={collaborator} owned={owned} />
    </span>
  );
});
