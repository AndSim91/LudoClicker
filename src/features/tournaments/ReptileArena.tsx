import { memo, useId } from "react";

/** I riflettori si accendono con la preparazione, le tribune crescono con la fama. */
export const ReptileArena = memo(function ReptileArena({ level, progress }: {
  level: number;
  progress: number;
}) {
  const id = useId();
  return (
    <svg className="reptile-landscape" viewBox="0 0 720 210" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <radialGradient id={id + "-sky"} cx=".57" cy=".56" r=".59">
          <stop stopColor="#51874a" /><stop offset=".48" stopColor="#123f30" /><stop offset="1" stopColor="#05140e" />
        </radialGradient>
        <linearGradient id={id + "-beam"} x2="0" y2="1">
          <stop stopColor="#d2ff88" /><stop offset="1" stopColor="#acff87" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={id + "-floor"} x2="0" y2="1">
          <stop stopColor="#317154" /><stop offset="1" stopColor="#081d15" />
        </linearGradient>
        <pattern id={id + "-lights"} width="10" height="9" patternUnits="userSpaceOnUse">
          <rect x="1" y="1" width="8" height="7" rx="1" fill="#eaffc7" />
        </pattern>
        <pattern id={id + "-crowd"} width="41" height="19" patternUnits="userSpaceOnUse">
          <path d="M1 3h4m6-1h4m19 2h3M7 12h3m12 0h4m4-1h3" stroke="#57b384" strokeWidth="4" />
          <path d="M21 3h3m14 8h3" stroke="#ddff91" strokeWidth="3" />
        </pattern>
      </defs>
      <rect width="720" height="210" fill={`url(#${id}-sky)`} />
      <g fill="none" stroke="#aaed80" opacity=".27">
        <circle cx="410" cy="27" r="95" /><circle cx="410" cy="27" r="108" strokeDasharray="1 9" strokeWidth="5" />
        <path d="m268 5 142 122L552 5M237 0l173 154L583 0" />
      </g>
      <path d="M335 18l55 16 20-19 20 19 55-16-18 50-57 33-57-33Z" stroke="#bef877" strokeWidth="2" fill="#0b2317" />
      <path d="m335 18 75 29 75-29-55 16-20-19-20 19Z" fill="#77aa37" />
      <path d="m347 30 55 21 8 39 8-39 55-21-19 9-44 10-44-10Z" fill="#497d37" />
      <path d="m360 45 39 12-10 10-19-6zm100 0-39 12 10 10 19-6zm-67 29 10 6-4-10zm34 0-10 6 4-10Z" fill="#dbff74" />
      <path d="m378 49 6 15 3-13zm64 0-6 15-3-13Z" fill="#0a2519" />
      {[-1, 1].map((side) => (
        <g key={side} transform={`translate(410 0) scale(${side} 1)`}>
          <path d="M61 121 341 17 422 24V210H0V121Z" fill="#061a16" />
          <g transform="skewY(-13)">
            <path d="M52 136H425V232H52Z" fill={`url(#${id}-crowd)`} opacity={.32 + level * .11} />
            <path d="M40 131H418M80 172H418" stroke="#55b574" strokeWidth="2" />
            <path d="M40 135H418M100 176H418" stroke="#adf691" strokeDasharray="22 7" opacity=".7" />
            <path d="M155 132h22v49l-11-9-11 9zm105 0h30v63l-15-13-15 13Z" fill="#61a233" />
          </g>
          <path d="M0 114H119L391 210H0Z" fill={`url(#${id}-floor)`} />
          <path d="M0 123H112L302 198H0M0 160H205M126 127l187 68" fill="none" stroke="#86d780" strokeWidth="1.6" />
          <g transform="translate(214 30) rotate(15)">
            <path d="M0 0v60" stroke="#112821" strokeWidth="7" />
            <rect x="-38" y="-12" width="76" height="25" rx="3" fill="#0a2017" />
            <path d="M-35 9H35L-17 209h-180Z" fill={`url(#${id}-beam)`} opacity={.24 + progress * .38} />
            <rect x="-35" y="-9" width="70" height="18" fill={`url(#${id}-lights)`} opacity={.65 + progress * .35} />
          </g>
          <path d="M212 210 297 178l27 10 33-18 59 12v28Z" fill="#05150f" />
        </g>
      ))}
      <ellipse cx="410" cy="160" rx="92" ry="25" fill="none" stroke="#86d780" strokeWidth="2" />
      <path d="M410 123v75" stroke="#86d780" />
      {[-1, 1].map((side) => (
        <g key={side} transform={`translate(410 163) scale(${side} 1)`}>
          <ellipse cx="61" cy="18" rx="43" ry="5" fill="#041910" opacity=".65" />
          <g fill="#071816" stroke="#4f975a" strokeWidth=".8">
            <path d="m65-16 8 5-6 11 10 9 23 10-12 1-28-13-12 2-8 12H29l11-19 13-5 5-12Z" />
            <path d="m66-15-9 10-14 3-13-9 3-4 12 6 12-9zm4 1 11 3 12-7 2 4-12 10-16-1Z" />
            <circle cx="59" cy="-24" r="7" />
          </g>
          <path d="M32-12 1-43" stroke={side === 1 ? "#83f9fd" : "#b9ff56"} strokeWidth="7" opacity=".56" />
          <path d="M32-12 1-43" stroke="#faffde" strokeWidth="2.4" />
        </g>
      ))}
      <path className="reptile-flare" d="m410 105 3 12 13 3-13 3-3 13-3-13-13-3 13-3Z" fill="#fcffcd" />
    </svg>
  );
});
