import { getSecretLegendaryProfile, SECRET_LEGENDARY_IDS } from "../content/secretLegendaries";
import type { GameState, SpecialCollaboratorId } from "./types";

export function getDiscoveredLegendaryIds(
  state: Pick<GameState, "legendaryCollaborators" | "network">,
): ReadonlySet<SpecialCollaboratorId> {
  // Enrolled now, or in an earlier school (their progress is kept): the Ludodex survives the prestige.
  // Who never enrolls is discovered at the first defeat (the network survives the prestige too).
  return new Set([
    ...state.legendaryCollaborators.enrolledProfileIds,
    ...Object.keys(state.legendaryCollaborators.retainedProgress) as SpecialCollaboratorId[],
    ...SECRET_LEGENDARY_IDS.filter((id) =>
      getSecretLegendaryProfile(id).recruitment === "never" &&
      (state.network.secretLegendaries?.[id]?.defeats ?? 0) > 0),
  ]);
}
