import { expect, it } from "vitest";
import { REPTILE_SECTORS } from "../../game/reptileSectors";
import { findIncidentSlot, INCIDENT_SLOTS } from "./reptileIncidentSlots";

it("non sovrappone gli imprevisti dello stesso settore e aspetta se le arene sono piene", () => {
  const sectors = REPTILE_SECTORS.filter((sector) => sector !== "gadget");
  const items: { slot: number }[] = [];
  for (const sector of [...sectors, "instructors", "instructors"] as const) {
    const slot = findIncidentSlot(sector, sectors, items);
    expect(slot).toBeDefined();
    items.push({ slot: slot! });
  }
  expect(new Set(items.map(({ slot }) => slot)).size).toBe(INCIDENT_SLOTS.length);
  expect(findIncidentSlot("instructors", sectors, items)).toBeUndefined();
  items.pop();
  expect(findIncidentSlot("instructors", sectors, items)).toBeDefined();
});

it("riserva la postazione Gadget quando il settore è attivo", () => {
  const occupied = [{ slot: INCIDENT_SLOTS.indexOf("social") }, { slot: INCIDENT_SLOTS.indexOf(null) }];
  expect(findIncidentSlot("social", REPTILE_SECTORS, occupied)).toBeUndefined();
  expect(findIncidentSlot("gadget", REPTILE_SECTORS, occupied)).toBe(INCIDENT_SLOTS.indexOf("gadget"));
});
