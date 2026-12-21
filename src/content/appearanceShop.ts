import {
  BIXIE, BLACK_BLADE, BLADE_NAMES, BUBBLE_PONY, HAIR, HIME_CUT, RAINBOW_BLADE, RETRO_WAVES, TUNIC_NAMES, TWIN_TAILS, type Tunic,
} from "./athleteLooks";
import { GYM_SABER_COLORS } from "./gymStages";
import { HILTS, HILT_IDS } from "./hilts";

// Gli identificativi salvati restano indipendenti da prezzi, nomi e tonalità.
function haircut<G extends keyof typeof HAIR>(category: G, value: keyof typeof HAIR[G] & string, price: number) {
  return { category, field: "hair" as const, id: `hair:${value}`, value, name: HAIR[category][value], price };
}
function tunic(id: string, value: Tunic, price: number) {
  return { category: "tunic" as const, field: "tunic" as const, id: `tunic:${id}`, value, name: TUNIC_NAMES[value], price };
}
function blade(id: string, value: string, price = 500) {
  return { category: "blade" as const, field: "blade" as const, id: `blade:${id}`, value, name: BLADE_NAMES[value], price };
}

export const APPEARANCE_SHOP = [
  haircut("male", "short", 50),
  haircut("male", "wave", 50),
  haircut("male", "shortCurls", 100),
  haircut("male", "curl", 100),
  haircut("male", "afro", 150),
  haircut("male", "ringlets", 150),
  haircut("male", "part", 300),
  haircut("male", "topknot", 300),
  haircut("male", "shortHawk", 500),
  haircut("male", "hawk", 500),
  haircut("male", "lowTail", 1_000),
  haircut("male", "mane", 1_000),
  haircut("male", "layeredMane", 2_500),
  haircut("male", "windsweptMane", 2_500),
  haircut("female", "fringe", 50),
  haircut("female", "bob", 50),
  haircut("female", "wavyBob", 100),
  haircut("female", "bun", 100),
  haircut("female", "ribbonPony", 150),
  haircut("female", "sidecut", 150),
  haircut("female", "pixie", 300),
  haircut("female", TWIN_TAILS, 300),
  haircut("female", HIME_CUT, 500),
  haircut("female", BUBBLE_PONY, 500),
  haircut("female", "longCurls", 1_000),
  haircut("female", RETRO_WAVES, 1_000),
  haircut("female", "sideBraid", 2_500),
  haircut("female", BIXIE, 2_500),
  tunic("yellow", "#ffda37", 500),
  tunic("orange", "#ff892b", 500),
  tunic("sky", "#45cdff", 500),
  tunic("black", "#090b11", 1_000),
  tunic("white", "#f7f8fa", 2_500),
  tunic("midnight", "#172b60", 5_000),
  tunic("burgundy", "#8e2346", 5_000),
  blade("dark-blue", "#2649e8"),
  blade("yellow", GYM_SABER_COLORS.legendary),
  blade("orange", "#ff8424"),
  blade("turquoise", "#10e3ce"),
  blade("fuchsia", "#ff52cc"),
  blade("magenta", "#df00ff"),
  blade("white", "#f7fcff", 1_000),
  blade("lime", "#b6fa28"),
  blade("purple", "#aa5bff"),
  blade("black", BLACK_BLADE, 25_000),
  blade("rainbow", RAINBOW_BLADE, 25_000),
  ...HILT_IDS.map(value => ({
    category: "hilt" as const, field: "hilt" as const, id: `hilt:${value}`, value, ...HILTS[value],
  })),
];

export type AppearanceItem = typeof APPEARANCE_SHOP[number];
