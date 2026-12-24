import { CalendarCheck, Clapperboard, Coins, Mail, Send, UsersRound } from "lucide-react";
import { formatCompactBalance, formatCompactNumber, formatExactCurrency, formatExactNumber } from "../../components/outlook-shell/resourceFormatting";
import { SOCIAL_EVENT_RATE } from "../../content/social";
import { getUpgradeEffectTotal } from "../../content/upgrades";
import { useGameState } from "../../game/GameStateContext";
import { selectActiveEmail } from "../../game/selectors";
import {
  getMonthlySocialIncome, getSocialDoubleFollowerChance, getSocialEventPromotionBonus, getSocialFollowerChance,
} from "../../game/social";
import { formatPercent } from "../../shared/formatters";
import { getSocialContentProgress, getWritingProgress } from "./collaboratorAutomationPresentation";
import { SectorDetails, SectorProgress, SectorResult } from "./PhoneSectorStats";
import { emailConversion } from "./sectorMetrics";

export function PhoneWritingStats({ idle }: { idle: boolean }) {
  const state = useGameState();
  const social = state.unlocks.social;
  const email = !idle || social ? selectActiveEmail(state) : undefined;
  const { emailsSent, trialsBooked, automatedCharacters } = state.statistics;

  if (!social) return (
    <>
      <div className="phone-sector-results">
        <SectorResult icon={Send} label="Email inviate" value={emailsSent} />
        <SectorResult icon={CalendarCheck} label="Prove prenotate" value={trialsBooked} />
      </div>
      <SectorDetails first={{ label: "Conversione", value: formatPercent(emailConversion(state.statistics)) }}
        second={{ label: "Caratteri", value: formatCompactNumber(automatedCharacters) }}>
        <p>Con {formatExactNumber(emailsSent)} email inviate hai ottenuto {formatExactNumber(trialsBooked)} prenotazioni per le prove.</p>
        <p>La redazione ha scritto {formatExactNumber(automatedCharacters)} caratteri in automatico.</p>
        {email && <p>Email in corso · {email.subject}</p>}
      </SectorDetails>
      <div className="phone-sector-work">
        <SectorProgress icon={Mail} label={email?.subject ?? "Email"} value={email ? getWritingProgress(email) : undefined} />
      </div>
    </>
  );

  const { followers } = state.school;
  const income = getMonthlySocialIncome(state);
  const chance = getSocialFollowerChance(state.upgrades);
  const double = getSocialDoubleFollowerChance(state.upgrades);
  const extra = getUpgradeEffectTotal(state.upgrades, "socialExtraFollowers");

  return (
    <>
      <div className="phone-sector-results">
        <SectorResult icon={UsersRound} label="Follower" value={followers} />
        <SectorResult icon={Coins} label="Sponsor al mese" value={formatCompactBalance(income)} />
      </div>
      <SectorDetails first={{ label: "Nuovo follower", value: formatPercent(chance) }}
        second={{ label: "Bonus eventi", value: `+${formatPercent(getSocialEventPromotionBonus(followers))}` }}>
        <p>Ogni contenuto ha il {formatPercent(chance)} di probabilità di portare almeno un follower.
          {double > 0 && ` Nel ${formatPercent(double)} dei casi ne porta due.`}
          {extra > 0 && ` In più, Progetto Influencer garantisce ${extra} follower per contenuto.`}
        </p>
        <p>Il bonus agli eventi cresce del {SOCIAL_EVENT_RATE}, senza limiti.</p>
        {(income >= 1_000 || followers >= 1_000_000) &&
          <p>Con {formatExactNumber(followers)} follower, le sponsorizzazioni rendono {formatExactCurrency(income)} al mese.</p>}
      </SectorDetails>
      <div className="phone-sector-work">
        <SectorProgress label="Contenuti" icon={Clapperboard} value={getSocialContentProgress(state)} />
        <SectorProgress label="Email" icon={Mail} value={email ? getWritingProgress(email) : undefined} />
      </div>
    </>
  );
}
