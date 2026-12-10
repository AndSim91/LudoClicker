import type { CSSProperties } from "react";

/*
 * Scena finale «L'Ordine completo» (§ 17.7): grafica 2D in stile Pokémon
 * del Game Boy, vista dall'alto. Palette a 4 verdi, personaggi in abiti
 * LudoSport in cerchio che fanno il saluto con le spade in alto, come
 * nelle foto del saluto in cerchio. Musica 8-bit: aggancio in
 * `FINALE_MUSIC_ID` (src/game/finale.ts), brano ancora da decidere.
 */

const PALETTE = {
  darkest: "#0f380f",
  dark: "#306230",
  light: "#8bac0f",
  lightest: "#9bbc0f",
} as const;

/** Otto personaggi in cerchio, vista dall'alto: testa, corpo, spada alzata. */
const CIRCLE = Array.from({ length: 8 }, (_, index) => {
  const angle = (index / 8) * Math.PI * 2 - Math.PI / 2;
  return {
    x: 200 + Math.cos(angle) * 130,
    y: 170 + Math.sin(angle) * 95,
    delay: 0.4 + index * 0.15,
    swordAngle: -18 + index * 4,
  };
});

export function FinaleArt() {
  return (
    <svg
      className="moment-art moment-finale"
      viewBox="0 0 400 340"
      aria-hidden="true"
      role="presentation"
    >
      <rect x="0" y="0" width="400" height="340" fill={PALETTE.lightest} />
      {/* Griglia di pixel, come uno schermo Game Boy. */}
      {Array.from({ length: 20 }, (_, row) => (
        <line key={`h${row}`} x1="0" y1={row * 17} x2="400" y2={row * 17} stroke={PALETTE.light} strokeWidth="1" />
      ))}
      {Array.from({ length: 25 }, (_, col) => (
        <line key={`v${col}`} x1={col * 16} y1="0" x2={col * 16} y2="340" stroke={PALETTE.light} strokeWidth="1" />
      ))}
      <circle className="moment-finale-ground" cx="200" cy="170" r="150" fill={PALETTE.light} />
      <circle className="moment-finale-ground" cx="200" cy="170" r="150" fill="none" stroke={PALETTE.dark} strokeWidth="4" />
      {/* Emblema al centro del cerchio. */}
      <g className="moment-finale-emblem">
        <circle cx="200" cy="170" r="34" fill={PALETTE.darkest} />
        <circle cx="200" cy="170" r="26" fill={PALETTE.light} />
        <text x="200" y="180" textAnchor="middle" fill={PALETTE.darkest} fontSize="26" fontFamily="monospace">
          Ω
        </text>
      </g>
      {CIRCLE.map((person, index) => (
        <g
          key={index}
          className="moment-finale-person"
          style={{ "--finale-delay": `${person.delay}s` } as CSSProperties}
        >
          {/* Spada alzata verso il centro. */}
          <g transform={`rotate(${person.swordAngle} ${person.x} ${person.y - 18})`}>
            <rect x={person.x - 2} y={person.y - 52} width="4" height="34" fill={PALETTE.darkest} />
            <rect x={person.x - 5} y={person.y - 20} width="10" height="3" fill={PALETTE.dark} />
          </g>
          {/* Testa e corpo, vista dall'alto. */}
          <rect x={person.x - 9} y={person.y - 14} width="18" height="14" fill={PALETTE.darkest} />
          <rect x={person.x - 12} y={person.y} width="24" height="26" fill={PALETTE.dark} />
          <rect x={person.x - 12} y={person.y} width="24" height="6" fill={PALETTE.lightest} />
        </g>
      ))}
      <text x="200" y="322" textAnchor="middle" fill={PALETTE.darkest} fontSize="13" fontFamily="monospace">
        L'ORDINE DELLE ONDE · 20 SCUOLE
      </text>
    </svg>
  );
}
