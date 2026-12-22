import { GAME_CONFIG } from "../game/config";
import { getFollowerTransferRange, getSocialEventPromotionBonus } from "../game/social";
import type { GameState } from "../game/types";
import { formatPercent, formatStat } from "../shared/formatters";

const { minLossPercent, maxLossPercent } = GAME_CONFIG.socialFollowerTransfer;

export const FOLLOWER_TRANSFER_RULE =
  `Chi ti segue in una nuova sede resta fedele al Network. Puoi perdere solo i follower acquisiti nella scuola attuale. La perdita di base è casuale, dal ${minLossPercent}% all’${maxLossPercent}%. Cresce sia con i nuovi follower sia con quelli già fedeli.`;
export const SOCIAL_EVENT_RATE = `${formatPercent(getSocialEventPromotionBonus(1_000))} ogni 1.000 follower`;

/** La conferma è l'unico momento in cui si estrae la perdita effettiva. */
export function formatFollowerTransferRange(school: GameState["school"]) {
  const { min, max } = getFollowerTransferRange(school);
  return min === max ? formatStat(min) : `${formatStat(min)}–${formatStat(max)}`;
}

export function describeFollowerTransfer(school: GameState["school"], retained: number) {
  if (!school.followers) return "";
  const joined = retained - (school.followersAtFoundation ?? 0);
  const lost = school.followers - retained;
  const gain = joined > 0 ? ` Il Network guadagna ${formatStat(joined)} follower.` : "";
  const loss = lost > 0
    ? ` Alla vecchia sede ${lost === 1 ? "resta un follower" : `restano ${formatStat(lost)} follower`}.`
    : "";
  return `${gain}${loss} Riparti con ${formatStat(retained)} follower e zero Fama.`;
}
