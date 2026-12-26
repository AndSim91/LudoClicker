import { ChevronRight, GraduationCap, Mail } from "lucide-react";
import { useId, useState, type ReactNode } from "react";
import { getFormLogo } from "../../content/formLogos";
import { PERSON_RARITIES } from "../../content/rarities";
import type { Collaborator, Contact, GameState } from "../../game/types";
import { CollaboratorAvatar } from "./CollaboratorAvatar";
import { CollaboratorMasterySummary } from "./CollaboratorMasterySummary";
import { CollaboratorStats } from "./CollaboratorStats";
import { PersonName } from "./PersonPresentation";
import "./collaboratorProfile.css";

export function CollaboratorProfile({ collaborator, contact, state, work, forms, training }: {
  collaborator: Collaborator;
  contact?: Contact;
  state: GameState;
  work: ReactNode;
  forms: ReactNode;
  training: ReactNode;
}) {
  const [showContact, setShowContact] = useState(false);
  const group = useId();
  const free = !collaborator.assignment;
  const badge = PERSON_RARITIES[collaborator.rarity].collaboratorBadgeLabel;
  return (
    <div className="collaborator-detail-scroll">
      <section className="collaborator-detail-identity">
        <div className="collaborator-showcase">
          <CollaboratorAvatar collaborator={collaborator} contact={contact} owned={state.appearancePurchases} fullLength />
          <CollaboratorStats collaborator={collaborator} contact={contact} state={state} portrait />
        </div>
        <div className="staff-name">
          <PersonName displayName={collaborator.displayName} rarity={collaborator.rarity}
            secretLegendary={Boolean(contact?.secretLegendaryId)} />
          {contact && <button type="button" aria-expanded={showContact} aria-controls={group}
            aria-label="Email del collaboratore" onClick={() => setShowContact(open => !open)}>
            <Mail aria-hidden="true" size={19} />
          </button>}
        </div>
        {contact && <span className="staff-email" hidden={!showContact} id={group}>{contact.email}</span>}
        {badge && <small>{badge}</small>}
      </section>
      {work}

      <CollaboratorMasterySummary state={state} collaborator={collaborator} group={group} defaultOpen={free} />
      <details className="staff-forms" name={group} open={!free}>
        <summary>
          {collaborator.forms.includes("form-1") && <img src={getFormLogo("form-1").assetPath} alt="" />}
          Forme conosciute
          <ChevronRight className="staff-chevron" aria-hidden="true" />
        </summary>
        {forms}
      </details>
      <details className="staff-training" name={group}
        onToggle={({ currentTarget }) => {
          if (currentTarget.open) currentTarget.scrollIntoView?.({ block: "nearest" });
        }}>
        <summary>
          <GraduationCap aria-hidden="true" /> Formazione
          <ChevronRight className="staff-chevron" aria-hidden="true" />
        </summary>
        {training}
      </details>
    </div>
  );
}
