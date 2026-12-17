import type { UpgradeLevels } from "../../../game/types";

// I rami si comprano in ordine libero. Solo «Stand riconoscibile» trasforma il gazebo.
export function eventSetup(upgrades: Partial<UpgradeLevels> = {}) {
  const stand = upgrades["recognizable-stand"] ?? 0;
  const rollUp = upgrades["wave-rollup"] ?? 0;
  return {
    sign: stand >= 1,
    branded: stand >= 2,
    sides: stand >= 3,
    wings: stand >= 4,
    lit: stand >= 5,
    black: rollUp >= 1,
    poster: rollUp >= 3,
    presentation: !!upgrades["prepared-presentation"],
    qr: !!upgrades["qr-cards"],
    arena: !!upgrades["coordinated-demo"],
    display: !!upgrades["demo-set"],
    gadgets: !!upgrades["gadget-event-stall"],
  };
}

export type EventSetup = ReturnType<typeof eventSetup>;
