import { getDepartureRiskReduction, getUpgradeEffectTotal } from "../content/upgrades";
import { formatPercent } from "../shared/formatters";
import { getCareer, isHomeWinner } from "./career";
import { GAME_CONFIG } from "./config";
import type { FoundedSchool, GameState } from "./types";

/*
 * Reputazione di rete (6.19). The prestige earns 2 points for the Accademico title that unlocked it,
 * 3 for a national title, the Fama points (each threshold doubles),
 * 4 for the Champion's Arena, 3 for the Reptile (or the Superba it became)
 * and 5 for the Chronicles won by the school left behind (15/10). Points are spent at the foundation, for good:
 * - six permanent upgrades, each with its own effect, up to 50 points;
 * - the network rent, which is consumed: each point locks 10% of the rent value
 *   of the school being left (members × base fee × 10%) as a fixed monthly
 *   rent. The points do not stay as levels, so the next school starts from 0%.
 */

export const REPUTATION_UPGRADE_IDS = [
  "writing",
  "events",
  "enrollment",
  "socialGadgets",
  "training",
  "genetics",
] as const;

export type ReputationUpgradeId = (typeof REPUTATION_UPGRADE_IDS)[number];
export type ReputationUpgradeLevels = Partial<Record<ReputationUpgradeId, number>>;

export const REPUTATION_UPGRADES: Record<ReputationUpgradeId, { label: string; description: string }> = {
  writing: { label: "Scrittura", description: "+1 carattere a ogni input, anche per Redazione e Social" },
  events: { label: "Eventi", description: "contatti trovati a ogni evento" },
  enrollment: { label: "Iscrizioni e Rinnovi", description: "probabilità base dopo la prova e rischio di mancato rinnovo a giugno" },
  // 15/10/2026 (Andrea): «Business Strategy», +25% a punto su ogni entrata che non sia la quota degli iscritti.
  // The id stays socialGadgets so the saves keep their points.
  socialGadgets: { label: "Business Strategy", description: "tutte le entrate tranne le quote degli iscritti" },
  training: { label: "Formazione", description: "velocità dei corsi di atleti, Istruttori, Tecnici e agonisti" },
  genetics: { label: "Genetica", description: "valori di base dei nuovi atleti e Preparazione atletica" },
};

export interface ReputationSpending {
  upgrades: ReputationUpgradeLevels;
  rent: number;
}

export const NO_REPUTATION_SPENDING: ReputationSpending = { upgrades: {}, rent: 0 };

export function getReputationStep(id: ReputationUpgradeId): number {
  return GAME_CONFIG.reputationStepByUpgrade[id] ?? GAME_CONFIG.reputationStep;
}

/** What `level` points give, as the Network page and the foundation show it. */
export function formatReputationEffect(id: ReputationUpgradeId, level: number): string {
  if (id === "writing") return `+${level} ${level === 1 ? "carattere" : "caratteri"}`;
  const bonus = `+${Math.round(level * getReputationStep(id) * 100)}%`;
  if (id === "enrollment") {
    return `${bonus} base dopo la prova · −${formatPercent(level * GAME_CONFIG.reputationRenewalStep)} rischio di mancato rinnovo`;
  }
  return bonus;
}

export function getReputationLevel(
  state: Pick<GameState, "network">,
  id: ReputationUpgradeId,
): number {
  return state.network.reputationUpgrades?.[id] ?? 0;
}

export function getReputationMultiplier(
  state: Pick<GameState, "network">,
  id: ReputationUpgradeId,
): number {
  return 1 + getReputationLevel(state, id) * getReputationStep(id);
}

/** I livelli si sommano tra loro. Il Network protegge solo la quota di rischio rimasta dopo la Chat. */
export function getRenewalProtection(state: Pick<GameState, "network" | "upgrades">) {
  const chat = getDepartureRiskReduction(state.upgrades);
  const network = getReputationLevel(state, "enrollment") * GAME_CONFIG.reputationRenewalStep;
  return { chat, network, combined: chat + (1 - chat) * network };
}

export type RenewalProtection = ReturnType<typeof getRenewalProtection>;

/**
 * Business Strategy: multiplies every euro the school earns except the members' fees
 * (Social, Gadget, Reptile, network rents and sponsors, deposit interest, prizes,
 * Missioni delle Onde, contributions from Eventi e Imprevisti).
 */
export function getBusinessMultiplier(state: Pick<GameState, "network">): number {
  return getReputationMultiplier(state, "socialGadgets");
}

/** Base Arena and Stile of new athletes: Genetica (Reputation) and Arena del Network. */
export function getAthleteGeneticsMultiplier(state: Pick<GameState, "network" | "upgrades">): number {
  return getReputationMultiplier(state, "genetics") *
    (1 + getUpgradeEffectTotal(state.upgrades, "athleteBaseStatsBonus"));
}

/**
 * Points added to the Arena and Stile rolls of new athletes, before Genetica:
 * GAME_CONFIG.athleteBaseStatsPerReputation (0,2 from 15/10) for every Reputation point
 * the network has earned (Andrea, 14/10, test).
 */
export function getAthleteBaseBonus(state: Pick<GameState, "statistics">): number {
  return getCareer(state).reputationEarned * GAME_CONFIG.athleteBaseStatsPerReputation;
}

/** Formazione: what Forms and teaching titles add to Arena and Stile, +20% per point. */
export function getFormBonusMultiplier(state: Pick<GameState, "network">): number {
  return getReputationMultiplier(state, "training");
}

function getReptileWin(state: GameState): "reptile" | "superba" | undefined {
  const wins = state.tournaments.reptile.hall.filter((entry) => isHomeWinner(entry, state.school.name));
  if (wins.length === 0) return undefined;
  return wins.some((entry) => entry.superba) ? "superba" : "reptile";
}

export interface PrestigeReputationPreview {
  famePoints: number;
  nextFamePoint: number;
  nationalWin: boolean;
  championsWin: boolean;
  reptileWin?: "reptile" | "superba" | undefined;
  chroniclesWin: boolean;
  /** Lettere di raccomandazione. */
  letterPoints: number;
  /** Gran Consiglio: the whole sum counts twice. */
  councilDoubled: boolean;
  /** Points earned by founding now. */
  points: number;
  /** Rent locked by each point spent on the network rent at this foundation. */
  rentPerPoint: number;
}

function getFameReputation(fame: number, completedFoundations: number) {
  const early = GAME_CONFIG.reputationFameEarly;
  let nextFamePoint: number = completedFoundations < early.foundations
    ? early.firstPoint
    : GAME_CONFIG.reputationFameFirstPoint;
  let famePoints = 0;
  while (fame >= nextFamePoint) {
    famePoints += 1;
    nextFamePoint *= GAME_CONFIG.reputationFameGrowth;
  }
  return { famePoints, nextFamePoint };
}

export function getPrestigeReputationPreview(state: GameState): PrestigeReputationPreview {
  const nationalWin = (state.tournaments.nationalTitlesCurrentSchool ?? 0) > 0;
  const championsWin = state.tournaments.championsVictoryCurrentSchool;
  const reptileWin = getReptileWin(state);
  const chroniclesWin = state.tournaments.chroniclesVictoryCurrentSchool === true;
  const { famePoints, nextFamePoint } = getFameReputation(state.school.fame, state.network.schoolCount);
  // Network delle Onde: Lettere di raccomandazione and Gran Consiglio.
  const letterPoints = getUpgradeEffectTotal(state.upgrades, "foundationReputationBonus");
  const councilDoubled = getUpgradeEffectTotal(state.upgrades, "foundationReputationDouble") > 0;
  // The Accademico title opens the prestige; the National is worth more.
  const basePoints = GAME_CONFIG.reputationAcademyTitlePoints +
    (nationalWin ? GAME_CONFIG.reputationNationalTitlePoints : 0) + famePoints +
    (championsWin ? GAME_CONFIG.reputationTournamentPoints.champions : 0) +
    (reptileWin ? GAME_CONFIG.reputationTournamentPoints.reptile : 0) +
    (chroniclesWin ? GAME_CONFIG.reputationTournamentPoints.chronicles : 0) +
    letterPoints;
  const rentValue = Math.max(0, state.school.activeMembers) *
    GAME_CONFIG.monthlyMemberFee * GAME_CONFIG.networkRentValueShare;
  return {
    famePoints,
    nextFamePoint,
    nationalWin,
    championsWin,
    reptileWin,
    chroniclesWin,
    letterPoints,
    councilDoubled,
    points: basePoints * (councilDoubled ? 2 : 1),
    rentPerPoint: rentValue * GAME_CONFIG.networkRentPointShare,
  };
}

export function getSpentReputation(spending: ReputationSpending): number {
  return REPUTATION_UPGRADE_IDS.reduce(
    (total, id) => total + (spending.upgrades[id] ?? 0),
    spending.rent,
  );
}

/** Whole points, no more than the available ones, permanent upgrades within their cap. */
export function isValidReputationSpending(
  state: Pick<GameState, "network">,
  spending: ReputationSpending,
  available: number,
): boolean {
  const amounts = [spending.rent, ...REPUTATION_UPGRADE_IDS.map((id) => spending.upgrades[id] ?? 0)];
  if (amounts.some((amount) => !Number.isSafeInteger(amount) || amount < 0)) return false;
  if (REPUTATION_UPGRADE_IDS.some((id) =>
    getReputationLevel(state, id) + (spending.upgrades[id] ?? 0) > GAME_CONFIG.reputationUpgradeMaxLevel
  )) return false;
  return getSpentReputation(spending) <= available;
}

export function getMonthlyNetworkRent(state: Pick<GameState, "network">): number {
  return state.network.monthlyRent;
}

/** The map keeps the Sede madre and the latest schools; the count stays exact. */
export function addSchoolToMap(schools: FoundedSchool[], school: FoundedSchool): FoundedSchool[] {
  const next = [...schools, school];
  const limit = GAME_CONFIG.networkMapSchoolsLimit;
  return next.length > limit ? [next[0], ...next.slice(-(limit - 1))] : next;
}
