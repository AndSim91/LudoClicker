import type { SpecialCollaboratorId } from "../game/types";
import { GYM_SABER_COLORS } from "./gymStages";

// Le chiavi storiche conservano acquisti, scelte dei preferiti e assegnazioni degli allievi.
export const WOLF_CUT = "ponytail" as const;
export const RETRO_WAVES = "doubleBun" as const;
export const BIXIE = "crownBraid" as const;
export const HIME_CUT = "lowBun" as const;
export const TWIN_TAILS = "braid" as const;
export const BUBBLE_PONY = "sideTail" as const;

export const STARTING_HAIR = {
  female: { [WOLF_CUT]: "Wolf cut", long: "Lunghi" },
  male: { crew: "Rasato", spike: "Ciuffo" },
};
export const HAIR = {
  female: { ...STARTING_HAIR.female, fringe: "Frangia", bob: "Caschetto", wavyBob: "Caschetto mosso",
    bun: "Chignon", ribbonPony: "Coda con fiocco", sidecut: "Rasatura laterale", pixie: "Pixie",
    [TWIN_TAILS]: "Doppie code", [HIME_CUT]: "Hime cut", [BUBBLE_PONY]: "Coda a bolle",
    longCurls: "Ricci lunghi", [RETRO_WAVES]: "Onde rétro",
    sideBraid: "Treccia laterale", [BIXIE]: "Bixie" },
  male: { ...STARTING_HAIR.male, short: "Corti", wave: "Mossi",
    shortCurls: "Ricci corti", curl: "Ricci ribelli", afro: "Afro", ringlets: "Boccoli", part: "Riga laterale",
    topknot: "Muccetto", shortHawk: "Cresta corta", hawk: "Cresta", lowTail: "Coda bassa",
    mane: "Chioma liscia", layeredMane: "Chioma scalata", windsweptMane: "Chioma al vento" },
};
export type AthleteGender = keyof typeof HAIR;
export type HairStyle = keyof typeof HAIR.female | keyof typeof HAIR.male;

// Anche per le comparse prive di scheda, nuca e frangia devono usare lo stesso taglio.
export function defaultSceneHair(gender?: AthleteGender): HairStyle | undefined {
  return gender === "female" ? WOLF_CUT : gender === "male" ? "spike" : undefined;
}

// Tavolozza delle divise di scena. Gli iscritti partono dai primi due colori.
export const TUNICS = ["#32b87c", "#ef4545", "#ffda37", "#ff892b", "#45cdff"] as const;
export const STARTING_TUNICS = [TUNICS[0], TUNICS[1]];
export const TUNIC_NAMES = {
  "#32b87c": "Verde", "#ef4545": "Rosso", "#ffda37": "Giallo", "#ff892b": "Arancione", "#45cdff": "Azzurro",
  "#090b11": "Nero", "#f7f8fa": "Bianco", "#172b60": "Blu notte", "#8e2346": "Bordeaux",
};
export type Tunic = keyof typeof TUNIC_NAMES;
export const BLACK_BLADE = "#050509";
// Anche nei salvataggi e negli effetti a tinta unita l'arcobaleno usa un colore valido.
export const RAINBOW_BLADE = "#40cfff";
export const RAINBOW_STOPS = ["#ff364e", "#ff8424", "#ffec36", "#42f369", RAINBOW_BLADE, "#5861ff", "#df20ff"];
export const STUDENT_BLADES = [GYM_SABER_COLORS.common, GYM_SABER_COLORS.rare, GYM_SABER_COLORS["secret-legendary"]];
export const BLADE_NAMES: Record<string, string> = {
  [GYM_SABER_COLORS.common]: "Blu", [GYM_SABER_COLORS.rare]: "Verde", [GYM_SABER_COLORS["secret-legendary"]]: "Rosso",
  "#2649e8": "Blu scuro", [GYM_SABER_COLORS.legendary]: "Giallo", "#ff8424": "Arancione", "#10e3ce": "Turchese",
  "#ff52cc": "Fucsia", "#df00ff": "Magenta", "#f7fcff": "Bianco", "#b6fa28": "Lime", "#aa5bff": "Viola",
  [BLACK_BLADE]: "Nera", [RAINBOW_BLADE]: "Arcobaleno",
};

// Preset artistici indicizzati per identità, anche quando si cambia scuola.
const male = (hair: keyof typeof HAIR.male) => ({ gender: "male" as const, hair });
const female = (hair: keyof typeof HAIR.female) => ({ gender: "female" as const, hair });
export const LEGENDARY_LOOKS = {
  "andrea-simonazzi": male("topknot"),
  "eva-parodi": female("long"),
  "andrea-ferrari": male("spike"),
  "marco-gabriele-fedozzi": male("lowTail"),
  "matteo-scarzello": male("wave"),
  "chris-usai": male("crew"),
  "guglielmo-oliveri": male("crew"),
  "niccolo-efrati": male("short"),
  "marco-palena": male("short"),
  "lorenzo-todaro": male("wave"),
  "elisa-brondolo": female(HIME_CUT),
  "ruggero-pini": male("short"),
  "adriano-panico": male("crew"),
  "pietro-scarica": male("spike"),
  "piero-dipalo": male("curl"),
  "sara-magnifico": female("bob"),
  "daniele-panizza": male("shortCurls"),
  "marco-brondolo": male("wave"),
  "daniele-maggi": male("ringlets"),
  "enrico-giovanetti": male("shortHawk"),
  "francesco-d-addosio": male("shortHawk"),
  "jacopo-viola": male("part"),
  "pierluigi-chimienti": male("shortHawk"),
  "marcello-lovo": male("ringlets"),
  "simone-pedrazzi": male("crew"),
  "antonio-rocchitelli": male("ringlets"),
  "ugo-cesare-tonelli": male("crew"),
  "paolo-scalzulli": male("wave"),
  "carlos-jimenez-moyano": male("spike"),
  "debora-girelli": female("ribbonPony"),
  "andrea-pini": male("crew"),
  "lorenzo-ferrario": male("layeredMane"),
} satisfies Record<SpecialCollaboratorId, { gender: AthleteGender; hair: HairStyle }>;
