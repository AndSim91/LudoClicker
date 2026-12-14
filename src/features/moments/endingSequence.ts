import { LUDODEX_LEGENDARIES, type LudodexLegendary } from "../../content/ludowiki";

const TESTERS = [
  "Matteo Scarzello", "Andrea Ferrari", "Eva Parodi", "Samuele Kni",
  "Simone Frattini", "Niccolò Efrati", "Lorenzo Tresoldi",
];

const PAGE_SIZE = 8;
export const CREDIT_MS = 6_000;
const INTRO_MS = 2_000;

function group(title: string, caption: string, kind: "testers" | LudodexLegendary["kind"]) {
  const names = kind === "testers" ? TESTERS : legends(kind);
  const pages = Array.from({ length: Math.ceil(names.length / PAGE_SIZE) }, (_, index) =>
    names.slice(index * PAGE_SIZE, (index + 1) * PAGE_SIZE));
  return { title, caption, kind, pages, duration: pages.length * CREDIT_MS };
}

// Ordine e accenti sono quelli del Ludodex, incluse le schede esterne.
function legends(kind: LudodexLegendary["kind"]) {
  return LUDODEX_LEGENDARIES.filter((person) => person.kind === kind)
    .map(({ firstName, lastName }) => `${firstName} ${lastName}`);
}

const THANKS = "Grazie per aver prestato i vostri nomi a LudoClicker.";
export const CREDIT_GROUPS = [
  group("Grazie ai tester", "Per le partite, le segnalazioni e la pazienza", "testers"),
  group("Leggendari", THANKS, "standard"),
  group("Leggendari segreti", THANKS, "secret"),
];

export function creditStart(index: number) {
  return CREDIT_GROUPS.slice(0, index).reduce((time, section) => time + section.duration, INTRO_MS);
}

export const SPECIAL_THANKS_START_MS = creditStart(CREDIT_GROUPS.length);
export const SPECIAL_THANKS_DURATION_MS = 9_000;
export const FAREWELL_MS = SPECIAL_THANKS_START_MS + SPECIAL_THANKS_DURATION_MS;
export const FINALE_DURATION_MS = FAREWELL_MS + 14_000;
