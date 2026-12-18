import type { SpecialCollaboratorId } from "../game/types";
import { GYM_SABER_COLORS, type GymRarity } from "./gymStages";

export const HAIR = {
  female: { ponytail: "Coda alta", bun: "Chignon", bob: "Caschetto", braid: "Treccia" },
  male: { spike: "Ciuffo", curl: "Ricci", crew: "Rasato", wave: "Mossi" },
};
export type AthleteGender = keyof typeof HAIR;
export type HairStyle = keyof typeof HAIR.female | keyof typeof HAIR.male;

// L'ordine fa parte dell'assegnazione stabile dei colori dei vecchi iscritti.
export const TUNICS = ["#32b87c", "#ef4545", "#ffda37", "#ff892b", "#45cdff"] as const;
export type Tunic = typeof TUNICS[number];
export const TUNIC_NAMES: Record<Tunic, string> = {
  "#32b87c": "Verde", "#ef4545": "Rosso", "#ffda37": "Giallo", "#ff892b": "Arancione", "#45cdff": "Azzurro",
};
export const STUDENT_BLADES = [GYM_SABER_COLORS.common, GYM_SABER_COLORS.rare, "#ff52cc", "#f7fcff"];
export const BLADE_NAMES: Record<string, string> = {
  [GYM_SABER_COLORS.common]: "Blu", [GYM_SABER_COLORS.rare]: "Verde", "#ff52cc": "Fucsia", "#f7fcff": "Bianco",
  [GYM_SABER_COLORS.legendary]: "Giallo", [GYM_SABER_COLORS["secret-legendary"]]: "Rosso",
};

export function bladeOptions(rarity: GymRarity) {
  return rarity === "legendary" || rarity === "secret-legendary"
    ? [...STUDENT_BLADES, GYM_SABER_COLORS[rarity]] : STUDENT_BLADES;
}

// Preset artistici indicizzati per identità, anche quando si cambia scuola.
const male = (hair: keyof typeof HAIR.male) => ({ gender: "male" as const, hair });
const female = (hair: keyof typeof HAIR.female) => ({ gender: "female" as const, hair });
export const LEGENDARY_LOOKS = {
  "andrea-simonazzi": male("spike"),
  "eva-parodi": female("ponytail"),
  "andrea-ferrari": male("wave"),
  "marco-gabriele-fedozzi": male("curl"),
  "matteo-scarzello": male("crew"),
  "chris-usai": male("wave"),
  "guglielmo-oliveri": male("spike"),
  "niccolo-efrati": male("curl"),
  "marco-palena": male("crew"),
  "lorenzo-todaro": male("wave"),
  "elisa-brondolo": female("bun"),
  "ruggero-pini": male("spike"),
  "adriano-panico": male("crew"),
  "pietro-scarica": male("wave"),
  "piero-dipalo": male("curl"),
  "sara-magnifico": female("braid"),
  "daniele-panizza": male("crew"),
  "marco-brondolo": male("wave"),
  "daniele-maggi": male("spike"),
  "enrico-giovanetti": male("crew"),
  "francesco-d-addosio": male("wave"),
  "jacopo-viola": male("curl"),
  "pierluigi-chimienti": male("spike"),
  "marcello-lovo": male("crew"),
  "simone-pedrazzi": male("wave"),
  "antonio-rocchitelli": male("spike"),
  "ugo-cesare-tonelli": male("crew"),
  "paolo-scalzulli": male("curl"),
  "carlos-jimenez-moyano": male("wave"),
  "debora-girelli": female("bob"),
  "andrea-pini": male("curl"),
  "lorenzo-ferrario": male("spike"),
} satisfies Record<SpecialCollaboratorId, { gender: AthleteGender; hair: HairStyle }>;
