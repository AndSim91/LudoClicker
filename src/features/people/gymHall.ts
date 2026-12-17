import { GYM_STAGES } from "../../content/gymStages";
import type { GymBox } from "./gymBox";

export type RackSide = 1 | -1;
export const mirrorX = (x: number, side: RackSide) => (side > 0 ? x : 640 - x);
export const PAIR_GAP = 62;
export const TAPE_RADIUS = 78;

export interface GymLayout {
  threshold: number;
  venue: "room" | "academy" | "hall";
  frame: GymBox;
  pairSpots: number[];
  judgeXs: [number, number][];
  racks: RackSide[];
}

// La scala è comune a tribune, pavimento, atleti e scintille. Il centro
// dell'inquadratura resta sull'arena principale anche a tetto aperto.
function frame(width: number, top: number, bottom = 200): GymBox {
  return { x: 320 - width / 2, y: top, w: width, h: bottom - top };
}

export function getGymLayout(stage: number): GymLayout {
  const { threshold } = GYM_STAGES[stage];
  const hall = threshold >= 3_000;
  const academy = threshold >= 500;
  const wide = threshold >= 2_000;
  // Due arene per lato. I giudici distano 7 unità dal nastro, lasciando
  // libero il passaggio tra campi adiacenti e quello alle rastrelliere.
  const centres = wide ? [215, 425, 5, 635] : threshold >= 100 ? [320, 120, 520] : [320];
  return {
    threshold,
    venue: hall ? "hall" : academy ? "academy" : "room",
    frame: threshold >= 10_000 ? frame(1440, -154, 210)
      : hall ? frame(1440, threshold >= 5_000 ? -110 : -84, 210)
        : threshold >= 1_000 ? frame(1340, -34) : academy ? frame(1120, -34) : frame(1000, 0, 192),
    pairSpots: centres.map((cx) => cx - PAIR_GAP / 2),
    judgeXs: wide ? centres.map((cx) => [cx - 85, cx + 85]) : [[220, 420]],
    racks: threshold >= 1_000 ? [1, -1] : [1],
  };
}

export function getRackSide(layout: GymLayout, pair: number): RackSide {
  return layout.racks.length > 1 && layout.pairSpots[pair] + PAIR_GAP / 2 < 320 ? -1 : 1;
}
