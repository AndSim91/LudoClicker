import { LUDODEX_LEGENDARIES, type LudodexLegendary } from "../../content/ludowiki";

const TESTERS = [
  "Matteo Scarzello", "Andrea Ferrari", "Eva Parodi", "Samuele Kni",
  "Simone Frattini", "Niccolò Efrati", "Lorenzo Tresoldi",
];

// Il primo passaggio segue «A Story of LudoClicker». Le repliche sono solo musicali.
export const FINALE_DURATION_MS = 154_920;
const INTRO_MS = 4_000;
const TESTERS_MS = 10_800;
export const SPECIAL_THANKS_START_MS = 42_000;
export const SPECIAL_THANKS_DURATION_MS = 13_500;
export const FAREWELL_MS = SPECIAL_THANKS_START_MS + SPECIAL_THANKS_DURATION_MS;
export const HARBOR_MS = 83_500;
const PAGE_SIZE = 8;

function group(title: string, caption: string, kind: "testers" | LudodexLegendary["kind"]) {
  const names = kind === "testers" ? TESTERS : legends(kind);
  const pages = Array.from({ length: Math.ceil(names.length / PAGE_SIZE) }, (_, index) =>
    names.slice(index * PAGE_SIZE, (index + 1) * PAGE_SIZE));
  return { title, caption, kind, pages };
}

// Ordine e accenti sono quelli del Ludodex, incluse le schede esterne.
function legends(kind: LudodexLegendary["kind"]) {
  return LUDODEX_LEGENDARIES.filter((person) => person.kind === kind)
    .map(({ firstName, lastName }) => `${firstName} ${lastName}`);
}

const THANKS = "Grazie per aver prestato i vostri nomi a LudoClicker.";
const testers = group("Grazie ai tester", "Per le partite, le segnalazioni e la pazienza", "testers");
const legendaryGroups = [
  group("Leggendari", THANKS, "standard"),
  group("Leggendari segreti", THANKS, "secret"),
];

const legendaryPages = legendaryGroups.reduce((count, group) => count + group.pages.length, 0);
const legendaryPageMs = (SPECIAL_THANKS_START_MS - INTRO_MS - TESTERS_MS) / legendaryPages;
export const CREDIT_GROUPS = [
  { ...testers, pageMs: TESTERS_MS / testers.pages.length },
  ...legendaryGroups.map((group) => ({ ...group, pageMs: legendaryPageMs })),
];

export function creditStart(index: number) {
  return CREDIT_GROUPS.slice(0, index).reduce((time, group) => time + group.pages.length * group.pageMs, INTRO_MS);
}
