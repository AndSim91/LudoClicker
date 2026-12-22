import { GAME_CONFIG } from "../game/config";
import { getSocialEventPromotionBonus, retainedFollowers } from "../game/social";
import { formatPercent, formatStat } from "../shared/formatters";

const { min, max } = GAME_CONFIG.socialFollowerLossPercent;

export const FOLLOWER_TRANSFER_RULE =
  `A ogni cambio di scuola perdi una quota casuale dei follower, dal ${min}% al ${max}%. Gli altri ti seguono senza aggiungere Fama.`;
export const SOCIAL_EVENT_RATE = `${formatPercent(getSocialEventPromotionBonus(1_000))} ogni 1.000 follower`;

/** La conferma è l'unico momento in cui si estrae la perdita effettiva. */
export function formatFollowerTransferRange(followers: number) {
  const low = retainedFollowers(followers, max);
  const high = retainedFollowers(followers, min);
  return low === high ? formatStat(low) : `${formatStat(low)}–${formatStat(high)}`;
}
