import {
  BIXIE, BLACK_BLADE, BLADE_NAMES, BUBBLE_PONY, HAIR, HIME_CUT, RAINBOW_BLADE, RETRO_WAVES, TUNIC_NAMES, TWIN_TAILS, type Tunic,
} from "./athleteLooks";
import { GYM_SABER_COLORS } from "./gymStages";

// Gli identificativi salvati restano indipendenti da prezzi, nomi e tonalità.
function haircut<G extends keyof typeof HAIR>(category: G, value: keyof typeof HAIR[G] & string, price: number) {
  return { category, field: "hair" as const, id: `hair:${value}`, value, name: HAIR[category][value], price };
}
function tunic(id: string, value: Tunic, price: number) {
  return { category: "tunic" as const, field: "tunic" as const, id: `tunic:${id}`, value, name: TUNIC_NAMES[value], price };
}
function blade(id: string, value: string, price: number) {
  return { category: "blade" as const, field: "blade" as const, id: `blade:${id}`, value, name: BLADE_NAMES[value], price };
}

export const APPEARANCE_SHOP = [
  haircut("male", "short", 50),
  haircut("male", "wave", 100),
  haircut("male", "shortCurls", 125),
  haircut("male", "curl", 150),
  haircut("male", "afro", 200),
  haircut("male", "ringlets", 225),
  haircut("male", "part", 250),
  haircut("male", "topknot", 500),
  haircut("male", "shortHawk", 750),
  haircut("male", "hawk", 1_000),
  haircut("male", "lowTail", 1_500),
  haircut("male", "mane", 2_500),
  haircut("male", "layeredMane", 3_000),
  haircut("male", "windsweptMane", 3_500),
  haircut("female", "fringe", 50),
  haircut("female", "bob", 100),
  haircut("female", "wavyBob", 125),
  haircut("female", "bun", 150),
  haircut("female", "ribbonPony", 200),
  haircut("female", "sidecut", 225),
  haircut("female", "pixie", 250),
  haircut("female", TWIN_TAILS, 500),
  haircut("female", HIME_CUT, 750),
  haircut("female", BUBBLE_PONY, 1_000),
  haircut("female", "longCurls", 1_500),
  haircut("female", RETRO_WAVES, 2_500),
  haircut("female", "sideBraid", 3_000),
  haircut("female", BIXIE, 3_500),
  tunic("yellow", "#ffda37", 250),
  tunic("orange", "#ff892b", 500),
  tunic("sky", "#45cdff", 1_000),
  tunic("black", "#090b11", 2_500),
  tunic("white", "#f7f8fa", 5_000),
  tunic("midnight", "#172b60", 10_000),
  tunic("burgundy", "#8e2346", 20_000),
  blade("dark-blue", "#2649e8", 500),
  blade("yellow", GYM_SABER_COLORS.legendary, 1_000),
  blade("orange", "#ff8424", 1_500),
  blade("turquoise", "#10e3ce", 2_000),
  blade("fuchsia", "#ff52cc", 2_500),
  blade("magenta", "#df00ff", 3_500),
  blade("white", "#f7fcff", 5_000),
  blade("lime", "#b6fa28", 7_500),
  blade("purple", "#aa5bff", 10_000),
  blade("black", BLACK_BLADE, 20_000),
  blade("rainbow", RAINBOW_BLADE, 25_000),
];

export type AppearanceItem = typeof APPEARANCE_SHOP[number];
