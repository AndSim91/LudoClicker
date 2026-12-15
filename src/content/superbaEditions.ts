/** Loghi originali, in ordine di sblocco. https://torneodellasuperba.vercel.app/#storia */
export const SUPERBA_EDITIONS = [
  {
    year: 2024,
    title: "La Superba Stellata",
    logo: "/assets/superba/2024.webp",
    story: "Il tramonto si mescola al blu della notte. Le pennellate ricordano la Notte stellata di Van Gogh. Sotto la Lanterna di Genova si alzano le onde della scuola.",
  },
  {
    year: 2025,
    title: "Mosaico",
    logo: "/assets/superba/2025.webp",
    story: "Il sole, la Lanterna e il mare si ricompongono in un mosaico. Le tessere hanno anche uno scopo pratico. Rendono il disegno più facile da stampare sulle magliette.",
  },
  {
    year: 2026,
    title: "Vetrata",
    logo: "/assets/superba/2026.png",
    story: "La Lanterna si staglia su una vetrata medievale. Nel cielo brillano tre stelle, una per ogni edizione. La luna custodisce un segreto.",
  },
] as const;

export type SuperbaEdition = typeof SUPERBA_EDITIONS[number];

export function nextSuperbaEdition(edition: SuperbaEdition) {
  return SUPERBA_EDITIONS.find((item) => item.year > edition.year);
}
