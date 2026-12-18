import { LUDODEX_LEGENDARIES, formatLudodexNumber, type LudodexLegendary } from "../../content/ludowiki";
import type { VictoryMomentLevel } from "../../game/moments";
import { nationalPhoto, type TeamPhoto } from "./national/teamPhoto";
import { reptileWinners, type ReptileWinners } from "./reptile/winners";
import { chroniclesChampion, type ChroniclesChampion } from "./chronicles/ceremony";
import {
  getLightInflationEventDescription,
  getOfficialSwordUnitCost,
  LIGHT_INFLATION_CAUSES,
  LIGHT_INFLATION_EVENT_TITLE,
  LIGHT_INFLATION_MOMENT,
} from "../../game/lightInflation";
import { formatCurrency, formatStat } from "../../shared/formatters";
import { getFinaleRequirements } from "../../game/finale";
import { CHRONICLES_KEY_MOMENT, CTHULHU_MOMENT, FINALE_MOMENT, FOUNDATION_MOMENT, GADGET_MOMENT, SCHOOL_TOURNAMENT_MOMENT, SOCIAL_MOMENT, SUPERBA_MOMENT } from "../../game/moments";
import { getReptileFameLevel } from "../../game/reptilePreparation";
import { SUPERBA_COPY } from "../../game/reptileUnlock";
import { GAME_CONFIG } from "../../game/config";
import { isSecretLegendaryId } from "../../game/legendaryAvailability";
import { getContactsById } from "../../game/runtimeIndexes";
import { memberProfile } from "../people/memberProfile";
import { athleteProfile, type AthleteProfile } from "../people/athleteMotion";
import type { CthulhuResult, GameState, MomentKey, TournamentResult } from "../../game/types";
import { CONSTELLATION_PRESTIGES, CONSTELLATION_SIZE, getLitStars, STAR_SCHOOLS, type FoundationStar } from "../../content/constellation";

/** Al termine la scena resta sul fotogramma finale fino alla chiusura. */
export const MOMENT_DURATION_MS = 6_500;

export type MomentContent =
  | { kind: "council"; kicker: string; title: string; body: string; seats: AthleteProfile[] }
  | {
      kind: "legendary";
      person?: LudodexLegendary;
      kicker: string;
      title: string;
      body: string;
      secret: boolean;
      name: string;
    }
  | {
      kind: "victory";
      kicker: string;
      title: string;
      body: string;
      level: VictoryMomentLevel;
      photo?: TeamPhoto;
      duo?: ReptileWinners;
      champions?: ChroniclesChampion[];
    }
  | {
      kind: "foundation";
      kicker: string;
      title: string;
      body: string;
      number: number;
      stars: FoundationStar[];
      dropped: number;
      previousName: string;
      previousCity: string;
      previousFame?: number;
      newcomerName: string;
      newcomerCity: string;
      follower: string | null;
      tally: string;
    }
  | { kind: "superba"; kicker: string; title: string; body: string; city: string; fameLabel: string }
  | { kind: "chronicles"; kicker: string; title: string; body: string }
  | { kind: "social"; kicker: string; title: string; body: string; followers: number }
  | { kind: "gadget"; kicker: string; title: string; body: string }
  | { kind: "tappa"; kicker: string; title: string; body: string }
  | { kind: "cthulhu"; kicker: string; title: string; body: string; epilogue: string; battle: CthulhuResult }
  | {
      kind: "finale";
      kicker: string;
      title: string;
      body: string;
      stars: number;
      secretLegendaries: number;
    }
  | { kind: "inflation"; kicker: string; title: string; body: string; oldPrice: string; newPrice: string; increase: string; rate: number };

/** The line under the name in the Leggendario scene. */
const LEGENDARY_BODY = "Si unisce alla nostra Scuola!";

/** The Consiglio is born with as many seats as collaborators unlock it. */
export const COUNCIL_SEATS = GAME_CONFIG.collaboratorAggregateUnlockCount;

/** Il ritorno a Genova dopo la prima vittoria a R’lyeh. */
export function describeFinale(state: GameState): MomentContent {
  const requirements = getFinaleRequirements(state);
  return {
    kind: "finale",
    kicker: "LudoClicker · Titoli di coda",
    title: "L’Ordine è al completo",
    body: "Avete completato il gioco. Si torna a Genova.",
    stars: requirements.stars,
    secretLegendaries: requirements.secretLegendaries,
  };
}

const CHRONICLES_KEY_CONTENT: MomentContent = {
  kind: "chronicles",
  kicker: "Prima Chiave",
  title: "La porta delle Chronicles si apre",
  body: "Le Leggende di LudoSport hanno deciso che sei degno di sfidarle",
};

/** «Il telefono» (concept S1, 06/10/2026): the counter runs to the followers of the unlock. */
function describeSocial(followers: number): MomentContent {
  return {
    kind: "social",
    kicker: `${GAME_CONFIG.socialUnlockCollaborators} collaboratori`,
    title: "La Redazione diventa Social",
    body: "La scuola sbarca online. Follower, sponsor e qualche balletto.",
    followers,
  };
}

/** «Il progetto sul banco». Sul foglio compaiono solo i quattro oggetti. */
const GADGET_CONTENT: MomentContent = {
  kind: "gadget",
  kicker: "Nazionale vinto",
  title: "Apre il Laboratorio Gadget",
  body: "Una vittoria così va messa su tutto.",
};

/** Tappa 1 «Podio» (07/10/2026): generic pupils, no names. */
const SCHOOL_TOURNAMENT_CONTENT: MomentContent = {
  kind: "tappa",
  kicker: "Tappa 1 · Ander Games",
  title: "Il primo Torneo Scolastico",
  body: "Il primo podio della scuola: Gli atleti festeggiano assieme ai propri compagni",
};

const VICTORY_COPY: Record<VictoryMomentLevel, { kicker: string; title: string; note: string }> = {
  national: {
    kicker: "Torneo Nazionale · primo titolo",
    title: "Campioni d’Italia",
    note: "Il tricolore in palestra vale due punti di Reputazione. E una foto di gruppo.",
  },
  champions: {
    kicker: "Prima vittoria",
    title: "In cima alla Champion’s Arena",
    note: "Il nome dell'Ordine gira in tutte le sale d'Europa.",
  },
  reptile: {
    kicker: "Reptile · prima vittoria",
    title: "Il Reptile è nostro",
    note: "La coppia dell'Ordine domina la gara a squadre.",
  },
  chronicles: {
    kicker: "Prima vittoria",
    title: "Una pagina nelle Chronicles",
    note: "Le Leggende di LudoSport si inchinano all’Ordine delle Onde.",
  },
};

function joinNames(names: readonly string[]): string {
  const unique = [...new Set(names)];
  return unique.length <= 1 ? unique.join("") : `${unique.slice(0, -1).join(", ")} e ${unique.at(-1)}`;
}

function getVictoryWinners(result?: TournamentResult) {
  if (!result) return [];
  const winners = [result.arenaRanking[0], result.styleRanking[0]].flatMap(id => {
    const person = result.participants.find(p => p.id === id);
    return person?.ownedContactId ? [person] : [];
  });
  return [...new Map(winners.map(p => [p.ownedContactId, p])).values()];
}

const UNITS = ["", "uno", "due", "tre", "quattro", "cinque", "sei", "sette", "otto", "nove"];
const TEENS = ["dieci", "undici", "dodici", "tredici", "quattordici", "quindici", "sedici", "diciassette", "diciotto", "diciannove"];
const TENS = ["", "", "venti", "trenta", "quaranta", "cinquanta", "sessanta", "settanta", "ottanta", "novanta"];
const FIRST_ORDINALS = ["", "prima", "seconda", "terza", "quarta", "quinta", "sesta", "settima", "ottava", "nona", "decima"];

function cardinal(value: number): string {
  if (value >= 100) {
    const hundreds = Math.floor(value / 100);
    return (hundreds === 1 ? "" : UNITS[hundreds]) + "cento" + (value % 100 ? cardinal(value % 100) : "");
  }
  if (value < 10) return UNITS[value];
  if (value < 20) return TEENS[value - 10];
  const tens = TENS[Math.floor(value / 10)];
  const unit = value % 10;
  if (!unit) return tens;
  return (unit === 1 || unit === 8 ? tens.slice(0, -1) : tens) + UNITS[unit];
}

/** «La seconda sede dell'Ordine», «L'undicesima …»; from the thousandth on, «La sede n° 1.000 …». */
export function getFoundationTitle(value: number): string {
  if (value >= 1000) return `La sede n° ${formatStat(value)} dell'Ordine`;
  let word: string;
  if (value <= 10) word = FIRST_ORDINALS[value];
  else {
    const number = cardinal(value);
    word = number.endsWith("tre") || number.endsWith("sei") ? `${number}esima` : `${number.slice(0, -1)}esima`;
  }
  return `${/^[aeiou]/.test(word) ? "L'" : "La "}${word} sede dell'Ordine`;
}

/** School numbers of the map entries: the Sede madre, then the latest ones (the map keeps 50). */
function getNumberedMap(state: GameState) {
  const map = state.network.schools;
  const offset = state.network.schoolCount - map.length;
  return map.map((school, index) => ({ school, number: index === 0 ? 1 : index + 1 + offset }));
}

/** Nuova sede n° `number` (2 … schoolCount + 1); `generic` hides names and cities (LudoWiki › Scene). */
export function describeFoundation(
  state: GameState,
  number: number,
  { follower = null, generic = false }: { follower?: string | null; generic?: boolean } = {},
): MomentContent {
  const map = new Map(getNumberedMap(state).map(({ number, school }) => [number, school]));
  const newcomer = number === state.network.schoolCount + 1 ? state.school : map.get(number);
  const anonymous = generic || !newcomer;
  const previous = map.get(number - 1);
  // Ogni sede illumina l'intera sezione con la propria Fama.
  const capacity = CONSTELLATION_PRESTIGES + 1;
  // La sede madre resta alla punta. Un vuoto nella mappa storica non deve
  // spostare la Fama della sede successiva sulle stelle sbagliate.
  const dropped = Math.max(0, number - 1 - capacity);
  const starred = Array.from({ length: Math.min(number - 1, capacity) },
    (_, i) => map.get(i === 0 ? 1 : i + 1 + dropped));
  const brightest = Math.max(1, ...starred.map((school) => school?.fame ?? 0));
  const fame = previous?.fame === undefined ? "" : ` con ${formatStat(previous.fame)} di Fama`;
  const before = getLitStars(number - 2);
  const lit = getLitStars(number - 1);
  return {
    kind: "foundation",
    kicker: `Network delle Onde · Sede n° ${number}${number === capacity ? " · Simbolo completo" : ""}`,
    title: getFoundationTitle(number),
    body: anonymous
      ? "Una nuova scuola entra nel Network delle Onde e illumina la costellazione."
      : `${previous?.name ?? "La scuola"} entra nel Network${fame}; ${newcomer.name} apre a ${newcomer.city}.` +
        (follower ? ` Ti segue ${follower}.` : ""),
    number,
    stars: STAR_SCHOOLS.slice(0, before).map((index) => {
      const fame = starred[index]?.fame;
      return { light: fame === undefined ? null : Math.sqrt(fame / brightest) };
    }),
    dropped,
    previousName: anonymous ? "" : previous?.name ?? "",
    previousCity: anonymous ? "" : previous?.city ?? "",
    previousFame: anonymous ? undefined : previous?.fame,
    newcomerName: anonymous ? "Nuova sede" : newcomer.name,
    newcomerCity: anonymous ? "" : newcomer.city,
    follower: anonymous ? null : follower,
    tally: number > capacity ? `Simbolo completo · ${number} sedi` : `${before} → ${lit} di ${CONSTELLATION_SIZE}`,
  };
}

/** Sedi whose scene can be shown by name: the previous school must still be on the map. */
export function getFoundationSceneNumbers(state: GameState): number[] {
  const known = new Set(getNumberedMap(state).map((entry) => entry.number));
  return [...known].reverse().map(number => number + 1)
    .filter(number => number === state.network.schoolCount + 1 || known.has(number));
}

/** Il rincaro di settembre muove il timbro. Il prezzo incorpora anche gli anni precedenti. */
function describeInflation(price: number, rate: number, cause: string): MomentContent {
  return {
    kind: "inflation",
    kicker: "Lama di Luce · Comunicazione ai rivenditori",
    title: LIGHT_INFLATION_EVENT_TITLE,
    body: getLightInflationEventDescription(cause),
    oldPrice: formatCurrency(price / (1 + rate)),
    newPrice: formatCurrency(price),
    rate,
    increase: `+${Math.round(rate * 100)}%`,
  };
}

/** The scenes of LudoWiki › Scene: the same moments with generic data. */
export function describeGenericMoment(state: GameState, key: MomentKey): MomentContent {
  if (key === FINALE_MOMENT) return describeFinale(state);
  if (key === FOUNDATION_MOMENT) return describeFoundation(state, state.network.schoolCount + 1, { generic: true });
  if (key === "legendary") {
    return {
      kind: "legendary",
      secret: false,
      kicker: "Leggendario · #???",
      title: "Un Leggendario",
      body: LEGENDARY_BODY,
      name: "Leggendario",
    };
  }
  if (key === CHRONICLES_KEY_MOMENT) return CHRONICLES_KEY_CONTENT;
  if (key === SCHOOL_TOURNAMENT_MOMENT) return SCHOOL_TOURNAMENT_CONTENT;
  if (key === GADGET_MOMENT) return GADGET_CONTENT;
  if (key === LIGHT_INFLATION_MOMENT) {
    const cause = LIGHT_INFLATION_CAUSES[Math.floor(Math.random() * LIGHT_INFLATION_CAUSES.length)];
    return describeInflation(GAME_CONFIG.officialSwordCost * 1.1, 0.1, cause);
  }
  if (key.startsWith("victory:")) {
    const level = key.slice("victory:".length) as VictoryMomentLevel;
    const copy = VICTORY_COPY[level] ?? VICTORY_COPY.national;
    return { kind: "victory", level, kicker: copy.kicker, title: copy.title, body: copy.note };
  }
  return describeMoment(state, key);
}

/** What a queued moment shows, read from the current state. */
export function describeMoment(state: GameState, key: MomentKey): MomentContent {
  const battle = state.finale?.cthulhu?.last;
  if (key === CTHULHU_MOMENT && battle) {
    return {
      kind: "cthulhu", battle,
      kicker: "R’lyeh · Il Grande Antico",
      title: battle.won ? "Cthulhu torna negli abissi" : "Il ruggito di Cthulhu",
      body: battle.won
        ? "I sei prescelti dell'Ordine delle Onde hanno sconfitto il grande antico!"
        : "Gli atleti fuggono dopo che tutte le spade della scuola sono state distrutte dal potere del grande antico.",
      epilogue: battle.won ? "La città sommersa si richiude" : "Il mondo è ancora in pericolo!",
    };
  }
  if (key === FINALE_MOMENT) return describeFinale(state);
  if (key === "council") {
    return {
      kind: "council",
      kicker: "Otto collaboratori",
      title: "Nasce il Consiglio delle Onde",
      body: "I Collaboratori hanno scelto i loro rappresentanti: da oggi il Consiglio guida tutte le squadre, settore per settore.",
      seats: state.collaborators.slice(0, COUNCIL_SEATS).map((person) => {
        const contact = getContactsById(state.contacts).get(person.contactId);
        if (contact) return memberProfile(contact, person, "lesson", state.appearancePurchases);
        return athleteProfile(person.forms, person.contactId, person.training?.formId, person.formBranchPreferences,
          isSecretLegendaryId(person.specialProfileId) ? "secret-legendary" : person.rarity);
      }),
    };
  }
  if (key === FOUNDATION_MOMENT) {
    // ponytail: the follower is the first contact of the new school (foundSchool puts it there);
    // the scene plays right after the foundation, before any other Leggendario can join.
    const first = state.contacts[0];
    const follower = first?.specialProfileId && first.status === "enrolled" ? `${first.firstName} ${first.lastName}` : null;
    return describeFoundation(state, state.network.schoolCount + 1, { follower });
  }
  if (key === CHRONICLES_KEY_MOMENT) return CHRONICLES_KEY_CONTENT;
  if (key === SCHOOL_TOURNAMENT_MOMENT) return SCHOOL_TOURNAMENT_CONTENT;
  if (key === SOCIAL_MOMENT) return describeSocial(state.school.followers);
  if (key === GADGET_MOMENT) return GADGET_CONTENT;
  if (key === SUPERBA_MOMENT) {
    const fame = state.tournaments.reptile.fameXp;
    return {
      kind: "superba",
      ...SUPERBA_COPY,
      city: state.school.city,
      fameLabel: `Fama ${formatStat(fame)} · livello ${getReptileFameLevel(fame)}`,
    };
  }
  if (key === LIGHT_INFLATION_MOMENT) {
    const event = state.lightInflation.event;
    return describeInflation(getOfficialSwordUnitCost(state), event?.increase ?? 0.1, event?.cause ?? LIGHT_INFLATION_CAUSES[0]);
  }
  if (key.startsWith("victory:")) {
    const level = key.slice("victory:".length) as VictoryMomentLevel;
    const copy = VICTORY_COPY[level] ?? VICTORY_COPY.national;
    if (level === "reptile") {
      const duo = reptileWinners(state);
      return {
        kind: "victory", level, duo,
        kicker: duo.logo ? "Torneo della Superba · prima vittoria" : copy.kicker,
        title: duo.logo ? "La Superba è nostra" : copy.title,
        body: duo.names ? `Titolo per ${joinNames(duo.names)}` : copy.note,
      };
    }
    const result = [...state.tournaments.results].reverse().find((event) => event.level === level);
    const winners = getVictoryWinners(result);
    const names = winners.map(p => `${p.firstName} ${p.lastName}`);
    if (level === "chronicles") {
      return {
        kind: "victory", level, kicker: copy.kicker, title: copy.title,
        champions: winners.map(person => chroniclesChampion(person, state)),
        body: names.length ? `Le Leggende di LudoSport si inchinano a ${names.join(" e ")}.` : copy.note,
      };
    }
    return {
      kind: "victory",
      level,
      photo: level === "national" ? nationalPhoto(state, result) : undefined,
      kicker: copy.kicker,
      title: copy.title,
      body: `${names.length > 0 ? `Titolo per ${joinNames(names)}. ` : ""}${copy.note}`,
    };
  }
  const profileId = key.slice("legendary:".length);
  const legendary = LUDODEX_LEGENDARIES.find((candidate) => candidate.id === profileId);
  const secret = legendary?.kind === "secret";
  const name = legendary ? `${legendary.firstName} ${legendary.lastName}` : "Un nuovo Leggendario";
  const rarity = secret ? "Leggendario Segreto" : "Leggendario";
  return {
    kind: "legendary",
    person: legendary,
    secret,
    kicker: legendary ? `${rarity} · ${formatLudodexNumber(legendary)}` : rarity,
    title: name,
    body: LEGENDARY_BODY,
    name,
  };
}
