import { POSES } from "./athletePoses";

// From the outside towards the court. The standing row leaves a gap for
// each seated athlete, and the door and the rack stay clear.
const places = [
  { x: 0, y: 141, size: .89, poses: [POSES.foldArms(), POSES.standRelaxed()] },
  { x: 35, y: 139, size: .85, poses: [POSES.standRelaxed(), POSES.foldArms()] },
  { x: 73, y: 141, size: .92, poses: [POSES.foldArms(), POSES.foldArms()] },
  { x: 108, y: 140, size: .87, poses: [POSES.standRelaxed(), POSES.standRelaxed()] },
  { x: 18, y: 156, size: .92, poses: [POSES.sitCrossLegged(), POSES.sitKneeUp()] },
  { x: 55, y: 158, size: .93, poses: [POSES.sitKneeUp(), POSES.sitCrossLegged()] },
  { x: 97, y: 155, size: .91, poses: [POSES.sitCrossLegged(), POSES.sitKneeUp()] },
];
// Due file più lunghe all'esterno di ciascuna rastrelliera.
const wings = [
  ...Array.from({ length: 8 }, (_, i) => ({
    ...places[i % 4], x: i * 27, y: 138 + (i * 3) % 5,
  })),
  ...Array.from({ length: 6 }, (_, i) => ({
    ...places[4 + i % 3], x: 8 + i * 35, y: 155 + i % 4,
  })),
];
// Nella Sala delle Forme i due gruppi lasciano al centro la rastrelliera.
const groupOffset = 218;
const groups = [...places, ...places.map((seat) => ({ ...seat, x: seat.x + groupOffset }))];

export function gymSeating(threshold: number) {
  if (threshold >= 2_000) return { seats: wings, scale: .69, start: -323, width: 173 };
  if (threshold >= 1_000) return { seats: groups, scale: 1, start: -311, width: 152 + groupOffset };
  if (threshold >= 500) return { seats: places, scale: .76, start: -101, width: 152 };
  return { seats: places, scale: 1, start: -158, width: 152 };
}
