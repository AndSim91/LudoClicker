import type { CSSProperties } from "react";
import type { SuperbaEdition } from "../../content/superbaEditions";

/** Un solo originale per lo stemma, la trama della scheda e il campo di gara. */
export function superbaTheme(edition?: SuperbaEdition) {
  if (!edition) return {};
  return {
    "data-superba": edition.year,
    style: { "--superba-logo": `url("${edition.logo}")` } as CSSProperties,
  };
}
