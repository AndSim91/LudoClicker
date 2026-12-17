import type { ReactNode } from "react";
import type { GymPrize } from "./gymHonours";

function Photo({ at, src }: { at: string; src: string }) {
  return (
    <g className="gym-photo" transform={at}>
      <rect x=".6" y="1" width="23" height="17" fill="#190c09" opacity=".8" />
      <rect width="23" height="17" fill="#ece1c9" />
      <image href={src} x="1" y="1" width="21" height="13" preserveAspectRatio="xMidYMid slice" />
      <circle cx="11" cy=".7" r="1.1" fill="#d26935" />
    </g>
  );
}

function Certificate({ at, ink }: { at: string; ink: string }) {
  return (
    <g className="gym-certificate" transform={at}>
      <rect x=".7" y="1" width="16" height="21" fill="#190c09" opacity=".8" />
      <rect width="16" height="21" fill="#e9d8b3" stroke="#99643b" strokeWidth=".6" />
      <rect x="1.2" y="1.2" width="13.6" height="18.6" fill="none" stroke={ink} strokeWidth=".55" />
      <path d="M4 5H12" stroke={ink} strokeWidth="1.6" />
      <path d="M3 8H13M4 10H12M3 12H13M3 16H7" stroke="#75543c" strokeWidth=".65" />
      <path d="M10 15L9 20L11 19L13 20L12 15" fill={ink} />
      <circle cx="11" cy="15.5" r="1.8" fill={ink} stroke="#fbba51" strokeWidth=".6" />
    </g>
  );
}

function Trophy({ x, metal, children, prize }: { x: number; metal: string; children: ReactNode; prize: GymPrize }) {
  return (
    <g className="gym-trophy" data-prize={prize} transform={`translate(${x} 60)`} fill={`url(#gym-${metal})`}>
      <ellipse rx="9" ry="1.3" fill="#0c0812" opacity=".75" />
      {children}
      <path d="M-5 -5H5L7 0H-7Z" fill="#191725" stroke="#ae855c" strokeWidth=".55" />
      <rect x="-3.6" y="-3.9" width="7.2" height="2.7" rx=".4" />
    </g>
  );
}

export function GymTrophies({ won, x, y, scale = 1 }: {
  won: ReadonlySet<GymPrize>; x: number; y: number; scale?: number;
}) {
  return (
    <g className="gym-trophies" transform={`translate(${x} ${y}) scale(${scale})`}>
      <defs>
        {[
          ["silver", "#465571", "#adc9e8", "#fff"],
          ["jade", "#076861", "#3ed6a3", "#deffde"],
          ["gold", "#ad5916", "#ffcd48", "#fffccc"],
          ["copper", "#722b25", "#f78949", "#ffddb7"],
          ["ice", "#20378c", "#438fff", "#b2f6ff"],
          ["ruby", "#781136", "#eb4164", "#ffd9bc"],
        ].map(([metal, shadow, base, light]) => (
          <linearGradient key={metal} id={`gym-${metal}`}>
            <stop stopColor={shadow} />
            <stop offset=".18" stopColor={base} />
            <stop offset=".34" stopColor={light} />
            <stop offset=".55" stopColor={base} />
            <stop offset=".83" stopColor={shadow} />
            <stop offset="1" stopColor={base} />
          </linearGradient>
        ))}
        <linearGradient id="gym-oak" x2="0" y2="1">
          <stop stopColor="#bb8042" /><stop offset=".22" stopColor="#633d29" /><stop offset="1" stopColor="#281d20" />
        </linearGradient>
        <radialGradient id="gym-showcase-light">
          <stop stopColor="#ffd680" stopOpacity=".39" />
          <stop offset="1" stopColor="#ff9931" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx="62" cy="65" rx="99" ry="61" fill="url(#gym-showcase-light)" opacity=".21" />
      <rect x="-2" y="3" width="127" height="68" rx="3" fill="#020914" opacity=".77" />
      <rect width="123" height="67" rx="2" fill="url(#gym-oak)" stroke="#120f14" strokeWidth="1.5" />
      <rect x="4" y="5" width="115" height="56" fill="#100f1b" stroke="#c49159" strokeWidth=".7" />
      <path d="M5 60L14 54H109L118 60Z" fill="#704b34" />
      {[24, 61, 99].map((x) => (
        <g key={x}>
          <ellipse cx={x} cy="28" rx="25" ry="31" fill="url(#gym-showcase-light)" />
          <path d={`M${x - 4} 6.5h8`} stroke="#fff2b0" strokeWidth="1.7" strokeLinecap="round" />
        </g>
      ))}
      {won.has("school") && <Certificate at="translate(9 12) rotate(-5)" ink="#763434" />}
      {won.has("academy") && <Photo at="translate(29 10) rotate(7)" src="/assets/porto-genova.webp" />}
      {won.has("national") && <Certificate at="translate(55 9) rotate(2)" ink="#30486e" />}
      {won.has("champions") && <Photo at="translate(73 15) rotate(-7)" src="/assets/ander-games/palestra.webp" />}
      {won.has("chronicles") && <Certificate at="translate(100 11) rotate(5)" ink="#7f2924" />}
      {won.has("school") && <Trophy prize="school" x={15} metal="silver">
        <path d="M-7 -24H7Q6 -16 1 -13V-8L5 -5H-5L-1 -8V-13Q-6 -16 -7 -24" />
        <path d="M-7 -24H7M-3 -13H3" stroke="#e0fbff" strokeWidth="1.3" />
      </Trophy>}
      {won.has("academy") && <Trophy prize="academy" x={32} metal="jade">
        <path d="M0 -29L7 -18L2 -7H5V-5H-5V-7H-2L-7 -18Z" />
        <path d="M0 -29L-2 -18L0 -8L-7 -18Z" fill="#a2ffe5" opacity=".65" />
        <path d="M0 -29V-8L7 -18Z" fill="#176b74" opacity=".5" />
      </Trophy>}
      {won.has("national") && <Trophy prize="national" x={53} metal="gold">
        <path d="M-7 -26H-12Q-12 -17 -4 -17M7 -26H12Q12 -17 4 -17" fill="none" stroke="url(#gym-gold)" strokeWidth="1.8" />
        <path d="M-9 -29H9L7 -19Q6 -15 2 -13V-9L6 -6V-5H-6V-6L-2 -9V-13Q-6 -15 -7 -19Z" />
        <path d="M-10 -29H10M-4 -13H4" stroke="url(#gym-gold)" strokeWidth="2" />
        <path d="M-9 -30H7M-6 -26L-5 -21" stroke="#fff5cd" />
      </Trophy>}
      {won.has("champions") && <Trophy prize="champions" x={74} metal="copper">
        <path d="M-5 -5V-7L-2 -9V-14H2V-9L5 -7V-5" />
        <path d="M-8 -21L0 -24L8 -21Q8 -11 0 -9Q-8 -11 -8 -21Z" stroke="#ffd293" strokeWidth=".7" />
        <path d="M-5 -19L0 -21L5 -19Q5 -14 0 -12Q-5 -14 -5 -19Z" fill="#763128" />
        <path d="M0 -20L2 -16L0 -14L-2 -16Z" fill="#ffc16b" />
      </Trophy>}
      {won.has("chronicles") && <Trophy prize="chronicles" x={92} metal="ice">
        <path d="M-6 -5L-4 -19L6 -29L3 -8L6 -5Z" />
        <path d="M-6 -5L6 -29L-4 -19Z" fill="#b9f1ff" opacity=".55" />
        <path d="M-6 -6L6 -16L3 -6Z" fill="#5ad6ff" />
      </Trophy>}
      {won.has("cthulhu") && <Trophy prize="cthulhu" x={109} metal="ruby">
        <path d="M-5 -5L-1 -10V-15H1V-10L5 -5Z" />
        <path d="M0 -23L2.5 -18L8 -17L4 -13L5 -8L0 -11L-5 -8L-4 -13L-8 -17L-2.5 -18Z" stroke="#ffb28e" strokeWidth=".6" />
      </Trophy>}
      {won.has("reptile") && (
        <g className="gym-medal" data-prize="reptile" transform="translate(96 4) rotate(-6)">
          <path d="M-7 0H-2L2 12H-2Z" fill="#13a2a3" />
          <path d="M2 0H7L2 12H-2Z" fill="#d63445" />
          <circle cy="15" r="6" fill="url(#gym-gold)" stroke="#754126" />
          <circle cy="15" r="4.3" fill="#b46b23" stroke="#fff0a5" strokeWidth=".6" />
          <path d="M-2 17L0 11.6L2 17L0 15.8Z" fill="#fff3b9" />
        </g>
      )}
      <path d="M5 6H14L5 27ZM20 6H25L5 53V40ZM87 6H99L75 60H63Z" fill="#e1f4ff" opacity=".09" />
      <path d="M5 61H118M0 1H123" stroke="#ecb463" strokeWidth=".9" />
      <rect x="-2" y="63" width="127" height="5" rx=".7" fill="url(#gym-oak)" />
      <rect width="123" height="68" rx="2" fill="#021127" opacity=".14" />
    </g>
  );
}
