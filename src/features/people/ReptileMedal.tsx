import { useId } from "react";
import { OpenTournamentCrest } from "../tournaments/OpenTournamentCrest";

const RIBBONS = [
  ["#0b403f", "#23b2ab", "#066864", "#059a99", "#034c4a"],
  ["#671327", "#e64451", "#983145", "#e25156", "#7c2231"],
];

// La stessa medaglia sul palco e nella bacheca, con lo stemma dell'edizione vinta.
export function ReptileMedal({ logo, shine }: { logo?: string; shine?: number }) {
  const id = useId();
  const gold = `url(#${id}-gold)`;
  const small = shine === undefined;
  return (
    <g className="reptile-medal">
      <defs>
        <clipPath id={id}><circle r="119" /></clipPath>
        <clipPath id={`${id}-face`}><circle r="98" /></clipPath>
        <linearGradient id={`${id}-gold`} x2=".95" y2=".35">
          {["#985216", "#ffdb71", "#fffac5", "#eeac3f", "#aa5c12", "#fac966", "#fff2ac", "#cc7823"].map(
            (color, i) => <stop key={color} offset={i / 7} stopColor={color} />,
          )}
        </linearGradient>
      </defs>
      {RIBBONS.map((colors, i) => (
        <g key={i} transform={`scale(${i ? 1 : -1} 1)`}>
          <linearGradient id={`${id}-r${i}`} x2=".93" y2=".32">
            {colors.map((c, j) => <stop key={c} offset={j / 4} stopColor={c} />)}
          </linearGradient>
          <path d={small ? "M47 -86L122 -293H42L-12 -94Z" : "M47 -86L196 -510H99L-12 -94Z"}
            fill={`url(#${id}-r${i})`} stroke="#d6b270" strokeWidth="1.4" />
          {!small && <path d="M43 -93L183 -507M-3 -94L115 -510" stroke="#ffeab0" opacity=".5" strokeWidth="2" fill="none" />}
        </g>
      ))}
      <circle cy="-115" r="23" fill="none" stroke={gold} strokeWidth="11" />
      <circle cy="7" r="119" fill="#4a2d0c" stroke="#301f0d" strokeWidth="4" />
      <circle r="119" fill={gold} stroke="#fff1ab" strokeWidth="2" />
      <circle r="106" fill="#9a5917" stroke="#ffe3a2" strokeWidth="6" strokeDasharray="3 5.325" />
      <circle r="102" fill="#082522" stroke="#fff7c0" strokeWidth="3" />
      {logo ? <image href={logo} x="-98" y="-98" width="196" height="196" clipPath={`url(#${id}-face)`} /> : (
        <svg x="-98" y="-98" width="196" height="196" viewBox="0 0 196 196">
          <OpenTournamentCrest theme="reptile" />
        </svg>
      )}
      {!small && (
        <g clipPath={`url(#${id})`}>
          <path d="M-45 155L57 -155H122L22 155Z" fill="#fffee4" opacity=".45" transform={`translate(${-260 + shine * 480} 0)`} />
        </g>
      )}
    </g>
  );
}
