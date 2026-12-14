import { SECRET_LEGENDARIES } from "../../content/secretLegendaries";
import type { RockPaperScissorsChoice, SecretLegendaryId } from "../../game/types";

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
