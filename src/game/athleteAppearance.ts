import { BLADE_NAMES, HAIR, LEGENDARY_LOOKS, STARTING_HAIR, TUNIC_NAMES, WOLF_CUT, type AthleteGender, type HairStyle, type Tunic } from "../content/athleteLooks";
import type { Contact, FormId } from "./types";
import { HILTS, type HiltId } from "../content/hilts";
import { GYM_SABER_COLORS } from "../content/gymStages";

export interface AthleteAppearance {
  hair?: HairStyle;
  tunic?: Tunic;
  blade?: string;
  hilt?: HiltId;
}

export type ApplyAppearance = (id: string, appearance: AthleteAppearance) => void;

export type BladeReaction = "recoil" | "stare";

/** La prova resta libera. Solo alla conferma Andrea sostituisce la lama rossa. */
export function resolveBladeChoice(contact: Contact, appearance: AthleteAppearance) {
  if (contact.specialProfileId !== "andrea-simonazzi" || appearance.blade !== GYM_SABER_COLORS["secret-legendary"]) {
    return undefined;
  }
  const kind: BladeReaction = contact.lastBladeReaction === "recoil" ? "stare" : "recoil";
  return { appearance: { ...appearance, blade: GYM_SABER_COLORS.common }, kind };
}

type Identity = Pick<Contact, "id" | "specialProfileId" | "secretLegendaryId" | "gender"> & Partial<Pick<Contact, "firstName" | "rarity">>;

// Nomi della rubrica del gioco. Per i salvataggi precedenti si ricostruisce
// la stessa assegnazione senza consumare estrazioni della simulazione.
const femaleNames = new Set([
  "Alessia", "Alice", "Anna", "Aurora", "Beatrice", "Camilla", "Caterina", "Chiara", "Cristina",
  "Elena", "Federica", "Francesca", "Giulia", "Ilaria", "Ludovica", "Maria", "Marta", "Martina",
  "Paola", "Sara", "Sofia", "Valentina", "Veronica", "Vittoria", "Laura Maria", "Greta", "Viola",
  "Irene", "Clara", "Eva", "Elisa", "Debora",
]);

export function prospectGender(firstName: string): AthleteGender {
  return femaleNames.has(firstName) ? "female" : "male";
}

// Ogni coppia atleta/taglio ha un punteggio stabile. Aggiungendo un taglio
// cambia solo chi lo preferisce a tutti quelli già disponibili.
function hairScore(seed: number, hair: HairStyle) {
  let score = seed;
  for (const char of hair) score = Math.imul(score ^ char.charCodeAt(0), 16777619);
  score = Math.imul(score ^ (score >>> 16), 0x7feb352d);
  score = Math.imul(score ^ (score >>> 15), 0x846ca68b);
  return (score ^ (score >>> 16)) >>> 0;
}

export function baseAppearance(person: Identity, owned?: readonly string[]) {
  const special = person.secretLegendaryId ?? person.specialProfileId;
  if (special && Object.hasOwn(LEGENDARY_LOOKS, special)) return LEGENDARY_LOOKS[special];
  let hash = 0;
  for (const char of person.id) hash = (Math.imul(hash, 31) + char.charCodeAt(0)) >>> 0;
  const gender = person.gender ?? (person.firstName ? prospectGender(person.firstName) : hash % 2 ? "male" : "female");
  const starters = STARTING_HAIR[gender];
  const cuts = owned?.length && person.rarity !== "legendary" ? HAIR[gender] : starters;
  let hair: HairStyle = gender === "male" ? "crew" : WOLF_CUT;
  let best = -1;
  for (const cut of Object.keys(cuts) as HairStyle[]) {
    if (!Object.hasOwn(starters, cut) && !owned?.includes(`hair:${cut}`)) continue;
    const score = hairScore(hash, cut);
    if (score > best) { hair = cut; best = score; }
  }
  return { gender, hair };
}

export function canChooseColors(forms: readonly FormId[]) {
  return forms.includes("course-y");
}

export function validAppearance(contact: Contact, value: AthleteAppearance) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  return Object.keys(value).every(key => key === "hair" || key === "tunic" || key === "blade" || key === "hilt")
    && (value.hilt === undefined || (typeof value.hilt === "string" && Object.hasOwn(HILTS, value.hilt)))
    && (value.hair === undefined || (typeof value.hair === "string" && Object.hasOwn(HAIR[baseAppearance(contact).gender], value.hair)))
    && (value.tunic === undefined || (typeof value.tunic === "string" && Object.hasOwn(TUNIC_NAMES, value.tunic)))
    && (value.blade === undefined || (typeof value.blade === "string" && Object.hasOwn(BLADE_NAMES, value.blade)));
}
