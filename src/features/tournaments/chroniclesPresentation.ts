import { SECRET_LEGENDARIES } from "../../content/secretLegendaries";
import type {
  ChroniclesChallenge, ChroniclesDuelResult, RockPaperScissorsChoice, SecretLegendaryId, TournamentResult,
} from "../../game/types";

export const CHOICE_LABELS: Record<RockPaperScissorsChoice, string> = {
  rock: "Sasso",
  paper: "Carta",
  scissors: "Forbice",
};

export const KEY_HINT = "Per ottenere una chiave, vinci Arena e Stile nella stessa edizione della Champion’s Arena.";

export function legendaryName(id: SecretLegendaryId) {
  const profile = SECRET_LEGENDARIES[id];
  return `${profile.firstName} ${profile.lastName}`;
}

export function latestHand(challenge: ChroniclesChallenge): ChroniclesDuelResult | undefined {
  const { legendaryId, discipline, playerWins, legendaryWins, hands } = challenge;
  const lastHand = hands.at(-1);
  if (lastHand) return { legendaryId, discipline, playerWins, legendaryWins, lastHand };
}

// The engine moves the deciding hand to the tournament record immediately.
export function playedHand(
  before: ChroniclesChallenge,
  active: ChroniclesChallenge | undefined,
  result: TournamentResult | undefined,
): ChroniclesDuelResult | undefined {
  if (active?.tournamentResultId === before.tournamentResultId && active.discipline === before.discipline) {
    return active.hands.length === before.hands.length + 1 ? latestHand(active) : undefined;
  }
  if (result?.id === before.tournamentResultId) {
    return result.chroniclesDuels?.find((duel) => duel.discipline === before.discipline);
  }
}
