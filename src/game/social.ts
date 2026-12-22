import { getBusinessMultiplier } from "./reputation";
import { getUpgradePrimaryEffectTotal } from "../content/upgrades";
import { GAME_CONFIG } from "./config";
import { roundCurrency } from "./economy";
import { nextRandom } from "./random";
import type { GameState, UpgradeLevels } from "./types";

const SOCIAL_CONTENT_CHARACTERS = [
  GAME_CONFIG.socialBaseContentCharacters,
  45_000,
  40_000,
  35_000,
  30_000,
  25_000,
] as const;
const SOCIAL_FOLLOWER_CHANCES = [
  GAME_CONFIG.socialBaseFollowerChance,
  0.6,
  0.7,
  0.8,
  0.9,
  0.95,
] as const;

/** Solo i nuovi arrivi da contenuti e tornei danno Fama, mai il pubblico di partenza. */
export function gainFollowers(
  { school, statistics }: Pick<GameState, "school" | "statistics">,
  gained: number,
) {
  return {
    school: { ...school, followers: school.followers + gained, fame: school.fame + gained },
    statistics: { ...statistics, socialFollowersGained: statistics.socialFollowersGained + gained },
  };
}

type SocialAudience = Pick<GameState["school"], "followers" | "followersAtFoundation">;

export function getLocalFollowers(school: SocialAudience): number {
  return school.followers - (school.followersAtFoundation ?? 0);
}

/** I fedeli restano. La quota dei nuovi cala con entrambi i pubblici fino al minimo garantito. */
function retainedFollowers(school: SocialAudience, baseLossPercent: number): number {
  const { networkScale, localScale, minRetentionPercent } = GAME_CONFIG.socialFollowerTransfer;
  const network = school.followersAtFoundation ?? 0;
  const local = getLocalFollowers(school);
  const share = (100 - baseLossPercent) / 100 / (1 + network / networkScale) / (1 + local / localScale);
  // Arrotonda per eccesso solo il minimo, così vale anche per pochi nuovi follower.
  const guaranteed = Math.ceil(local * minRetentionPercent / 100);
  return network + Math.max(guaranteed, Math.round(local * share));
}

export function getFollowerTransferRange(school: SocialAudience) {
  const { minLossPercent, maxLossPercent } = GAME_CONFIG.socialFollowerTransfer;
  return {
    min: retainedFollowers(school, maxLossPercent),
    max: retainedFollowers(school, minLossPercent),
  };
}

export function transferFollowers(school: SocialAudience, seed: number) {
  if (getLocalFollowers(school) === 0) return { retained: school.followers, nextSeed: seed };
  const { minLossPercent, maxLossPercent } = GAME_CONFIG.socialFollowerTransfer;
  const [roll, nextSeed] = nextRandom(seed);
  const lossPercent = minLossPercent + Math.floor(roll * (maxLossPercent - minLossPercent + 1));
  return { retained: retainedFollowers(school, lossPercent), nextSeed };
}

function boundedLevel(levels: UpgradeLevels, id: keyof UpgradeLevels, maximum: number): number {
  return Math.min(maximum, Math.max(0, Math.floor(levels[id] ?? 0)));
}

export function getSocialContentCharacters(levels: UpgradeLevels): number {
  return SOCIAL_CONTENT_CHARACTERS[
    boundedLevel(levels, "social-content-synthesis", SOCIAL_CONTENT_CHARACTERS.length - 1)
  ];
}

export function getSocialFollowerChance(levels: UpgradeLevels): number {
  return SOCIAL_FOLLOWER_CHANCES[
    boundedLevel(levels, "winning-advertising", SOCIAL_FOLLOWER_CHANCES.length - 1)
  ];
}

export function getSocialDoubleFollowerChance(levels: UpgradeLevels): number {
  return boundedLevel(levels, "winning-advertising", 5) >= 5
    ? GAME_CONFIG.socialDoubleFollowerChance
    : 0;
}

export function getSocialEventPromotionBonus(followers: number): number {
  return Math.max(0, followers) * GAME_CONFIG.socialEventPromotionPerFollower;
}

export function getSocialFollowerValue(levels: UpgradeLevels): number {
  const values = GAME_CONFIG.socialFollowerValues;
  return values[boundedLevel(levels, "marketing-course", values.length - 1)];
}

export function getMonthlySocialIncome(state: GameState): number {
  if (!state.unlocks.social) return 0;
  const anderBonus = getUpgradePrimaryEffectTotal(
    state.upgrades,
    "order-secretariat",
  );
  return roundCurrency(
    state.school.followers *
      getSocialFollowerValue(state.upgrades) *
      (1 + anderBonus) *
      getBusinessMultiplier(state),
  );
}
