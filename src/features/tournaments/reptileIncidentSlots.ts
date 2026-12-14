import type { ReptileSector } from "../../game/types";

/** Three by two in landscape, two by three on phones. The arenas take overflow. */
export const INCIDENT_SLOTS = [
  "social", "instructors", "events", "equipment", null, "gadget",
] as const;

export const INCIDENT_LOCATIONS: Record<ReptileSector, string> = {
  social: "Stand della diretta",
  instructors: "Tavolo arbitri",
  events: "Ingresso e accrediti",
  equipment: "Rastrelliera",
  gadget: "Banchetto e trofei",
};

export function findIncidentSlot(
  sector: ReptileSector,
  sectors: readonly ReptileSector[],
  items: readonly { slot: number }[],
): number | undefined {
  const free = (index: number) => !items.some((item) => item.slot === index);
  const own = INCIDENT_SLOTS.indexOf(sector);
  if (free(own)) return own;
  const arena = INCIDENT_SLOTS.findIndex((zone, index) =>
    (!zone || !sectors.includes(zone)) && free(index)
  );
  return arena < 0 ? undefined : arena;
}
