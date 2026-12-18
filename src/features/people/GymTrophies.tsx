import { SchoolBackdrop } from "../arena/VenueBackdrops";
import { GenoaHarbor } from "../harbor/GenoaHarbor";
import { previewUrl } from "../ludowiki/previewUrl";
import { GymTrophy } from "./GymTrophy";
import { ReptileMedal } from "./ReptileMedal";
import type { GymPrize } from "./gymHonours";

function Photo({ at, children }: { at: string; children: React.ReactNode }) {
  return (
    <g className="gym-photo" transform={at}>
      <rect x=".6" y="1" width="23" height="17" fill="#190c09" opacity=".8" />
      <rect width="23" height="17" fill="#ece1c9" />
      {children}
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

export function GymTrophies({ won, x, y, scale = 1, medalLogo }: {
  won: ReadonlySet<GymPrize>; x: number; y: number; scale?: number; medalLogo?: string;
}) {
  const firstPodium = won.has("school") && won.size === 1;
  return (
    <g className="gym-trophies" transform={`translate(${x} ${y}) scale(${scale})`}>
      <defs>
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
      {won.has("school") && (
        <>
          <Certificate at={firstPodium ? "translate(94 13) rotate(7) scale(1.14)" : "translate(30 12) rotate(6) scale(.8)"} ink="#763434" />
          {/* Stampa del fotogramma finale di TappaOneArt, senza rimontare la scena in palestra. */}
          <image className="gym-photo" href={previewUrl("primo-podio")} width="70" height="37"
            transform={firstPodium ? "translate(9 16) rotate(-3)" : "translate(5 13) rotate(-5) scale(.41)"} />
          <GymTrophy prize="school" x={firstPodium ? 86 : 15} y={60} />
        </>
      )}
      {won.has("academy") && (
        <Photo at="translate(44 10) rotate(7) scale(.8)">
          <GenoaHarbor animated={false} x="1" y="1" width="21" height="13" preserveAspectRatio="xMidYMid slice" />
        </Photo>
      )}
      {won.has("national") && <Certificate at="translate(63 10) rotate(2) scale(.83)" ink="#30486e" />}
      {won.has("champions") && (
        <Photo at="translate(76 13) rotate(-7) scale(.8)">
          <svg x="1" y="1" width="21" height="13" viewBox="0 0 640 300" preserveAspectRatio="xMidYMid slice">
            <SchoolBackdrop animated={false} />
          </svg>
        </Photo>
      )}
      {won.has("chronicles") && <Certificate at="translate(100 11) rotate(5)" ink="#7f2924" />}
      {won.has("academy") && <GymTrophy prize="academy" x={31} y={60} />}
      {won.has("national") && <GymTrophy prize="national" x={51} y={60} />}
      {won.has("champions") && <GymTrophy prize="champions" x={76} y={60} />}
      {won.has("chronicles") && <GymTrophy prize="chronicles" x={92} y={60} />}
      {won.has("cthulhu") && <GymTrophy prize="cthulhu" x={109} y={60} />}
      {won.has("reptile") && (
        <g className="gym-medal" data-prize="reptile" transform="translate(97 19) rotate(-6) scale(.05)">
          <ReptileMedal logo={medalLogo} />
        </g>
      )}
      <path d="M5 6H14L5 27ZM20 6H25L5 53V40ZM87 6H99L75 60H63Z" fill="#e1f4ff" opacity=".09" />
      <path d="M5 61H118M0 1H123" stroke="#ecb463" strokeWidth=".9" />
      <rect x="-2" y="63" width="127" height="5" rx=".7" fill="url(#gym-oak)" />
      <rect width="123" height="68" rx="2" fill="#021127" opacity=".14" />
    </g>
  );
}
