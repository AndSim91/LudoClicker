import { useState, type ReactNode } from "react";
import { usePhone } from "../../shared/usePhone";
import { OfficialStatValue } from "../../components/common/OfficialStatValue";
import type { Collaborator, Contact, FormId } from "../../game/types";
import { getPresentedRarityLabel, getRarityClassName } from "../../shared/rarityPresentation";
import { FormPathMap } from "./FormPathMap";
import { MemberPermanenceLabel } from "./MemberPermanenceLabel";
import type { MemberPermanence } from "./peoplePresentation";
import { FormLogoStrip, PersonName } from "./PersonPresentation";

/**
 * One member in the «Schede» view of the roster (4.7): the same facts as a
 * table row, laid out as a card. The row's controls arrive as children.
 */
export function MemberCard({
  contact,
  forms,
  collaborator,
  path,
  status,
  permanence,
  preparation,
  hiddenStatsHint,
  portrait,
  favoriteButton,
  cancelButton,
  training,
  pathMap = false,
}: {
  contact: Contact;
  forms: FormId[];
  collaborator?: Collaborator;
  path: string;
  status: string;
  permanence?: MemberPermanence;
  preparation?: { arena: number; style: number };
  hiddenStatsHint: string;
  portrait?: ReactNode;
  favoriteButton: ReactNode;
  cancelButton: ReactNode;
  training: ReactNode;
  /** Modalità Onde draws the whole curriculum instead of the learned logos. */
  pathMap?: boolean;
}) {
  const phone = usePhone();
  const [expanded, setExpanded] = useState(false);
  const showDetails = !phone || expanded;
  const secret = Boolean(contact.secretLegendaryId);
  const rarityClass = getRarityClassName(contact.rarity, secret);
  const name = `${contact.firstName} ${contact.lastName}`;
  const memberStatus = (
    <p className="member-card-status">{permanence ? <MemberPermanenceLabel permanence={permanence} /> : status}</p>
  );
  return (
    <article className={`member-card ${rarityClass}`} aria-label={name}>
      <header>
        {portrait ?? <span className="member-card-avatar" aria-hidden="true">
          {contact.firstName.charAt(0)}{contact.lastName.charAt(0)}
        </span>}
        <span className="member-card-identity">
          <PersonName displayName={name} rarity={contact.rarity} secretLegendary={secret} />
          {showDetails && <span className={`member-email rarity-address ${rarityClass}`}>{contact.email}</span>}
        </span>
        {favoriteButton}
        {showDetails && cancelButton}
      </header>
      {phone && !expanded ? (
        <div className="member-meta">
          <span className="member-card-path">{path}</span>
          {memberStatus}
        </div>
      ) : <div className="member-card-path">
        <strong className={`member-rarity rarity-name ${rarityClass}`}>
          {getPresentedRarityLabel(contact.rarity, secret)}
        </strong>
        {pathMap && showDetails ? null : <span>{path}</span>}
      </div>}
      {phone && expanded && memberStatus}
      {phone && <button type="button" className="member-expand" aria-expanded={expanded}
        aria-label={`Dettagli e corsi di ${name}`} onClick={() => setExpanded(!expanded)}>
        {expanded ? "Riduci scheda −" : <span className="sr-only">Dettagli e corsi</span>}
      </button>}
      {showDetails && (pathMap ? (
        <FormPathMap
          forms={forms}
          instructorForms={collaborator?.instructorForms}
          technicianForms={collaborator?.technicianForms}
          eLearningForms={collaborator?.eLearningInstructorForms}
        />
      ) : (
        <FormLogoStrip
          forms={forms}
          instructorForms={collaborator?.instructorForms}
          technicianForms={collaborator?.technicianForms}
          eLearningForms={collaborator?.eLearningInstructorForms}
          showLabels={false}
        />
      ))}
      {showDetails && <dl className="member-card-stats">
        <div>
          <dt>Arena</dt>
          <dd>{preparation ? <OfficialStatValue value={preparation.arena} /> : <span title={hiddenStatsHint}>???</span>}</dd>
        </div>
        <div>
          <dt>Stile</dt>
          <dd>{preparation ? <OfficialStatValue value={preparation.style} /> : <span title={hiddenStatsHint}>???</span>}</dd>
        </div>
      </dl>}
      {!phone && memberStatus}
      {showDetails && <div className="member-card-training">{training}</div>}
    </article>
  );
}
