import { LUDOWIKI_CHAPTERS, type LudoWikiChapter } from "../../content/ludowiki";
import { PERSON_RARITIES } from "../../content/rarities";
import { stripKeywordMarkup } from "../../shared/keywordMarkup";

function normalize(text: string) {
  return text.toLocaleLowerCase("it-IT").normalize("NFD").replace(/\p{Diacritic}/gu, "")
    .replaceAll("’", "'").replace(/\s+/g, " ").trim();
}

function chapterText(chapter: LudoWikiChapter) {
  const numbers = chapter.numbers === "rarity-overview"
    ? Object.values(PERSON_RARITIES).flatMap((rarity) => [rarity.label, rarity.collaboratorDescription])
    : chapter.numbers.flatMap(({ label, value, detail }) => [label, value, detail]);
  return [
    chapter.group, chapter.title, chapter.summary, chapter.introduction,
    ...chapter.steps.flatMap(({ label, detail }) => [label, detail]),
    ...numbers, ...chapter.rules,
    chapter.example?.title, ...(chapter.example?.lines ?? []), chapter.note,
  ].join(" ");
}

// Il manuale è statico. Indicizziamo il testo leggibile una volta sola.
const index = LUDOWIKI_CHAPTERS.map((chapter) => ({
  chapter,
  title: normalize(chapter.title),
  text: normalize(stripKeywordMarkup(chapterText(chapter))),
}));

export function searchManual(query: string) {
  const term = normalize(query);
  if (!term) return LUDOWIKI_CHAPTERS;
  return index.filter(({ text }) => text.includes(term))
    .sort((a, b) => Number(b.title.includes(term)) - Number(a.title.includes(term)))
    .map(({ chapter }) => chapter);
}
