import { memo } from "react";

const stands = Array.from({ length: 4 }, (_, i) => (
  <g key={i} transform={`translate(0 ${37 * i}) skewY(-21)`}>
    <path d="M117 453H635" stroke="#437667" strokeWidth="2" />
    {Array.from({ length: 44 }, (_, j) => (
      <circle key={j} cy={446 - (j * 29 + i * 13) % 16} cx={127 + j * 11} r={j % 5 === 0 ? 2.5 : 1.55}
        fill={(j + i) % 2 ? "#b8e3b2" : "#ebb959"} opacity={.52 + .28 * Math.sin(i * 19 + j * 3)} />
    ))}
  </g>
));

export const Lighting = memo(function Lighting() {
  return (
    <defs>
      <linearGradient id="rt-gold" x2=".95" y2=".35">
        <stop stopColor="#985216" /><stop offset=".25" stopColor="#ffdb71" /><stop offset=".5" stopColor="#fffac5" />
        <stop offset=".78" stopColor="#fac966" /><stop offset="1" stopColor="#cc7823" />
      </linearGradient>
      <radialGradient id="rt-amber">
        <stop stopColor="#ffe077" /><stop offset="1" stopColor="#f1ae3b" stopOpacity="0" />
      </radialGradient>
      <radialGradient id="rt-lime">
        <stop stopColor="#d2ff96" stopOpacity=".84" /><stop offset="1" stopColor="#00be72" stopOpacity="0" />
      </radialGradient>
      <linearGradient id="rt-floor" x2="0" y2="1">
        <stop stopColor="#24604a" /><stop offset=".25" stopColor="#143332" /><stop offset=".86" stopColor="#020e10" />
      </linearGradient>
      <linearGradient id="rt-cone" x2="0" y2="1">
        <stop stopColor="#f6ffda" stopOpacity=".87" /><stop offset=".7" stopColor="#89efb0" stopOpacity=".08" />
        <stop offset="1" stopColor="#5efbc0" stopOpacity="0" />
      </linearGradient>
      <linearGradient id="rt-letter" x2="0" y2="1">
        <stop offset=".64" stopColor="#020e10" stopOpacity="0" /><stop offset=".78" stopColor="#020e10" />
      </linearGradient>
    </defs>
  );
});

export function ReptileArena({ time, lit }: { time: number; lit: number }) {
  return (
    <>
      <image href="/assets/reptile-smoke-backdrop.webp" width="1200" height="660" preserveAspectRatio="xMidYMid slice" />
      <ellipse cx="600" cy="374" rx="572" ry="328" fill="url(#rt-lime)" opacity={.45 * lit} />
      {[-1, 1].map(side => (
        <g key={side} transform={`translate(600 0) scale(${side} 1)`}>
          <path d="M92 427L620 207V430Z" fill="#061617" stroke="#396758" strokeWidth="3" />
          <g opacity={lit}>{stands}</g>
          <g transform="translate(345 52) rotate(8)" opacity={lit}>
            <path opacity=".6" d={`M-74 6L${-437 + 64 * Math.sin(time * 1.6)} 473H130L74 6Z`} fill="url(#rt-cone)" />
            <rect x="-78" y="-10" width="156" height="23" rx="5" fill="#0c1a17" stroke="#95b98e" />
            {Array.from({ length: 12 }, (_, i) => <rect key={i} x={-72 + 12.3 * i} y="-6" width="9" height="14" rx="2" fill="#f3ffda" />)}
            <ellipse rx="167" ry="63" opacity=".8" fill="url(#rt-lime)" />
          </g>
          <path d="M485 -5H564V169L525 200 485 169Z" fill="#08161a" stroke="#b48b47" strokeWidth="2" />
          <path d="M490 -5H559V165L525 192 490 165Z" stroke="#526753" fill="#111f1e" />
          <image href="/assets/orders/onde.webp" x="500" y="52" width="50" height="84" />
        </g>
      ))}
      <rect y="421" width="1200" height="225" fill="url(#rt-floor)" />
      <ellipse cx="600" cy="481" rx="523" ry="58" fill="#0b2725" stroke="#a79558" strokeWidth="2" />
      <ellipse cx="600" cy="482" rx="509" ry="54" fill="none" stroke="#68b093" strokeWidth="1.5" />
      {[-1, 1].map(side => (
        <ellipse key={side} cx={600 + 280 * side} cy="489" rx="150" ry="33" fill="url(#rt-lime)" opacity={.69 * lit} />
      ))}
    </>
  );
}
