import { DAYLIGHT } from "./harborGeometry";

/** Fondale all'alba. La stanza controlla la parallasse attraverso la finestra. */
export function GenoaSunrise() {
  return (
    <div className="pov-harbour" style={{ backgroundImage: `url("${DAYLIGHT.sunrise}")` }}>
      <svg viewBox="0 0 830 760">
        {[0, 1, 2, 3, 4, 5].map(i => (
          <g key={i} transform={`translate(${55 + 87 * i} ${192 + 43 * Math.sin(i * .63)}) scale(${.55 + .4 * Math.cos(i * 2.7) ** 2})`}>
            <path className="pov-gull" style={{ animationDelay: `${-i * .24}s` }} d="M-12 -6Q-3 -7 0 0Q3 -7 12 -5" />
          </g>
        ))}
        {Array.from({ length: 60 }, (_, i) =>
          <rect key={i} x={(i * 273.19) % 830} y={638 + i * 57.43 % 116} width={8 + i % 23} height="2.8"
            className="pov-glint" style={{ animationDelay: `${-i * .59}s` }} />)}
      </svg>
    </div>
  );
}

/** Vista dalla banchina. La scena sovrappone il proprio allestimento. */
export function GenoaPromenade() {
  return (
    <>
      <defs>
        <radialGradient id="pa-sun">
          <stop stopColor="#ffffea" />
          <stop offset=".18" stopColor="#fff495" stopOpacity=".78" />
          <stop offset="1" stopColor="#ffb241" stopOpacity="0" />
        </radialGradient>
        <path id="pa-star" d="M0 -7L1 -1L8 0L1 1L0 7L-1 1L-8 0L-1 -1Z" fill="#ffffdd" />
        <g id="pa-yacht">
          <path d="M-27 0L25 -4L16 4H-18Z" fill="#174468" />
          <path d="M-27 0L25 -4L22 -1L-21 2Z" fill="#fff9cd" />
          <path d="M-16 -2L-10 -7H4L12 -3" fill="#eea868" />
          <path d="M-3 -5V-60M-22 0L-3 -58L20 -3" stroke="#255572" strokeWidth="1" fill="none" />
          <path d="M-3 -57L8 -54L-3 -51Z" fill="#ff8657" />
        </g>
      </defs>
      <image href={DAYLIGHT.promenade} x="-720" width="2640" height="316" />
      <circle id="pa-beacon" cx="100" cy="29" r="18" fill="url(#pa-sun)" />
      <g id="pa-lift" fill="none">
        <path d="M-5 -82L-5 -12M5 -82L5 -12M0 -82V-9" stroke="#54728c" strokeWidth="1" />
        <path d="M-16 -6L-7 -13H7L16 -6V5H-16Z" fill="#ece7cf" stroke="#446e86" />
        <path d="M-16 -6H16V2H-16Z" fill="#327ba1" />
        <path d="M-9 -6V2M-3 -6V2M4 -6V2M10 -6V2" stroke="#c5e1dc" />
      </g>
      <g id="pa-skybirds" strokeLinecap="round" fill="none">
        {Array.from({ length: 6 }, (_, i) => (
          <path key={i} stroke={i < 3 ? "#244e66" : "#ffffdc"} strokeWidth="1.9" />
        ))}
      </g>
      <g id="pa-ripples">
        {Array.from({ length: 21 }, (_, i) => (
          <use
            key={i}
            href="#pa-star"
            transform={`translate(${i < 10 ? 100 + ((i * 37) % 109) : (i * 317) % 1200} ${146 + ((i * 19) % 39)}) scale(${0.32 + (i % 4) * 0.13})`}
          />
        ))}
      </g>
      <g id="pa-sail">
        <path d="M-41 4Q-20 1 43 2L26 5L-58 6Z" fill="#fffccf" opacity=".7" />
        <use href="#pa-yacht" />
        <path d="M-5 -53Q-9 -31 -26 -10L-6 -9Z" fill="#fff8d8" />
        <path d="M0 -51L0 -9L18 -8Z" fill="#ffe5ae" />
        <path d="M-5 -28L-5 -21L-20 -17L-16 -23Z" fill="#ff8250" />
      </g>
    </>
  );
}
