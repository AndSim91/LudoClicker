import { ChevronDown, ChevronRight, Clapperboard, Coins, Mail, UsersRound } from "lucide-react";
import { useId } from "react";
import { ProgressBar } from "../../components/common/ProgressBar";
import { formatCompactBalance, formatCompactNumber, formatExactCurrency, formatExactNumber } from "../../components/outlook-shell/resourceFormatting";
import { getCollaboratorMasteryProgress } from "../../content/mastery";
import { SOCIAL_EVENT_RATE } from "../../content/social";
import { getUpgradeEffectTotal } from "../../content/upgrades";
import { useGameState } from "../../game/GameStateContext";
import { selectActiveEmail } from "../../game/selectors";
import {
  getMonthlySocialIncome, getSocialDoubleFollowerChance, getSocialEventPromotionBonus, getSocialFollowerChance,
} from "../../game/social";
import type { Collaborator, Contact, GameState } from "../../game/types";
import { formatPercent } from "../../shared/formatters";
import { CollaboratorAvatar } from "./CollaboratorAvatar";
import { getSocialContentProgress, getWritingProgress } from "./collaboratorAutomationPresentation";
import { PersonName } from "./PersonPresentation";
import { SectorScene } from "./SectorScene";

function SocialProgress({ label, value, icon: Icon }: {
  label: string;
  value?: number;
  icon: typeof Mail;
}) {
  const text = value === undefined ? "In attesa" : `${Math.round(value)}%`;
  return (
    <div>
      <span><Icon size={15} aria-hidden="true" />{label}<strong>{text}</strong></span>
      <ProgressBar label={label} value={value ?? 0} valueText={text} />
    </div>
  );
}

export function PhoneSocialOverview({ idle }: { idle: boolean }) {
  const state = useGameState();
  const { followers } = state.school;
  const income = getMonthlySocialIncome(state);
  const chance = getSocialFollowerChance(state.upgrades);
  const double = getSocialDoubleFollowerChance(state.upgrades);
  const extra = getUpgradeEffectTotal(state.upgrades, "socialExtraFollowers");
  const email = selectActiveEmail(state);

  return (
    <div className="social-overview">
      <SectorScene role="writing" social idle={idle} />
      <div className="social-results">
        <div>
          <UsersRound aria-hidden="true" />
          <span>Follower</span>
          <strong>{followers < 1_000_000 ? formatExactNumber(followers) : formatCompactNumber(followers)}</strong>
        </div>
        <div>
          <Coins aria-hidden="true" />
          <span>Sponsor al mese</span>
          <strong>{formatCompactBalance(income)}</strong>
        </div>
      </div>
      <details className="social-bonuses">
        <summary>
          <span>Nuovo follower <strong>{formatPercent(chance)}</strong></span>
          <span>Bonus eventi <strong>+{formatPercent(getSocialEventPromotionBonus(followers))}</strong></span>
          <ChevronDown size={16} aria-hidden="true" />
        </summary>
        <p>Ogni contenuto ha il {formatPercent(chance)} di probabilità di portare almeno un follower.
          {double > 0 && ` Nel ${formatPercent(double)} dei casi ne porta due.`}
          {extra > 0 && ` In più, Progetto Influencer garantisce ${extra} follower per contenuto.`}
        </p>
        <p>Il bonus agli eventi cresce del {SOCIAL_EVENT_RATE}, senza limiti.</p>
        {(income >= 1_000 || followers >= 1_000_000) &&
          <p>Con {formatExactNumber(followers)} follower, le sponsorizzazioni rendono {formatExactCurrency(income)} al mese.</p>}
      </details>
      <div className="social-work">
        <SocialProgress label="Contenuti" icon={Clapperboard} value={getSocialContentProgress(state)} />
        <SocialProgress label="Email" icon={Mail} value={email ? getWritingProgress(email) : undefined} />
      </div>
    </div>
  );
}

export function PhoneSocialMember({ collaborator, contact, owned, showEmail, onOpen }: {
  collaborator: Collaborator;
  contact?: Contact;
  owned: GameState["appearancePurchases"];
  showEmail: boolean;
  onOpen: () => void;
}) {
  const mastery = getCollaboratorMasteryProgress(collaborator.mastery?.writing);
  const descriptionId = useId();
  return (
    <button type="button" className="social-member" onClick={onOpen}
      aria-describedby={descriptionId}
      aria-label={`Apri dettagli di ${collaborator.displayName}`}>
      <CollaboratorAvatar collaborator={collaborator} contact={contact} owned={owned} />
      <span className="social-member-copy">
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
