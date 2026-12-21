import type { AcquisitionEventDefinition } from "../../content/events";
import { GAME_CONFIG } from "../../game/config";
import {
  EVENT_CONTACT_BASE_SCALE,
  getBaseExpectedEventContacts,
  getEventContactMultiplier,
  getEventMarketAvailability,
} from "../../game/eventRewards";
import type { GameState } from "../../game/types";

export const POTENTIAL_LEVELS = ["Molto bassa", "Bassa", "Media", "Alta", "Altissima"] as const;

// At 100 points a sword breaks. Count the wear after equipment upgrades.
export function wearLevel(wear: number) {
  if (wear <= 0) return 0;
  const load = wear / GAME_CONFIG.equipmentBreakLoad;
  if (load <= 0.1) return 1;
  if (load <= 0.25) return 2;
  if (load <= 0.5) return 3;
  if (load < 1) return 4;
  return 5;
}

// Preview a new event without drawing a reward or revealing a running event's result.
// The engine rounds its base roll and the bonus separately. Calculate the school-wide
// factors once for the whole list, never on a countdown tick.
export function eventContactRanges(state: GameState) {
  const scale = EVENT_CONTACT_BASE_SCALE * getEventMarketAvailability(state);
  const bonusScale = Math.max(0, getEventContactMultiplier(state) - scale);
  const floor = state.collaborators.length < GAME_CONFIG.eventZeroContactProtectionCollaboratorThreshold ? 1 : 0;
  return (event: AcquisitionEventDefinition) => {
    const bonus = getBaseExpectedEventContacts(event) * bonusScale;
    const min = Math.min(...event.contactOutcomes.map(outcome => outcome.min));
    const max = Math.max(...event.contactOutcomes.map(outcome => outcome.max));
    const low = Math.max(floor, Math.floor(min * scale) + Math.floor(bonus));
    const high = Math.max(floor, Math.ceil(max * scale) + Math.ceil(bonus));
    return low === high ? String(high) : `${low}–${high}`;
  };
}
