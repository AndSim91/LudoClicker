import type { ChroniclesHand } from "../../game/types";
import { GenoaSky } from "../harbor/GenoaHarbor";
import "../../styles/chronicles-sky.css";

const constellations = [
  [[-12, 209], [51, 183], [124, 202], [198, 144], [259, 112], [303, 131]],
  [[938, 113], [1038, 86], [1103, 121], [1180, 75], [1251, 94], [1305, 49]],
  [[-4, 274], [66, 306], [126, 274], [144, 351], [219, 387], [243, 423]],
  [[834, 420], [919, 448], [966, 397], [1048, 373], [1078, 313]],
  [[430, 207], [482, 156], [512, 114], [573, 129], [636, 102], [703, 125], [762, 102], [833, 178]],
];

// Una sola traccia per fascia di luminosità anziché un elemento per ogni granello.
function dust(band: number) {
  let seed = 799 + band;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  return Array.from({ length: 580 }, () => {
    const x = random() * 1385 - 54;
    const p = x / 1280;
    const y = 380 - 260 * p + 54 * Math.sin(8 * p + 1.3) + 42 * Math.sin(4.4 * p - .77) +
      (random() + random() + random() - 1.5) * (94 + 61 * Math.cos(9 * p));
    return `M${Math.round(x)} ${Math.round(y)}h.1`;
  }).join("");
}

const mist = [0, 1, 2, 3].map(dust);

export function Starlight({ points }: { points: number[][] }) {
  return (
    <g stroke="none">
      {points.map(([x, y], i) => (
        <use key={i} href="#clash-star" transform={`translate(${x} ${y}) scale(${i % 3 ? .55 : 1})`} />
      ))}
    </g>
  );
}

export function ChroniclesSky({ outcome }: Pick<ChroniclesHand, "outcome">) {
  const impactX = outcome === "draw" ? 640 : outcome === "player" ? 711 : 569;
  return (
    <>
      <GenoaSky />
      <svg className="clash-sky" viewBox="0 0 1280 800" aria-hidden="true">
        <defs>
          <radialGradient id="clash-halo">
            <stop stopColor="white" /><stop offset=".18" stopColor="#ffe4a3" stopOpacity=".82" />
            <stop offset="1" stopColor="#ffba6f" stopOpacity="0" />
          </radialGradient>
          <g id="clash-star">
            <circle r="14" fill="url(#clash-halo)" opacity=".7" />
            <path fill="#fffce1" d="M0-12 1.75-2 9 0 1.75 2 0 12-1.75 2-9 0-1.75-2Z" />
          </g>
          <radialGradient id="clash-aura">
            <stop stopColor="white" />
            <stop offset=".25" stopColor="white" stopOpacity=".6" />
            <stop offset=".55" stopColor="white" stopOpacity=".2" />
            <stop offset="1" stopColor="white" stopOpacity="0" />
          </radialGradient>
          <mask id="clash-glow" maskContentUnits="objectBoundingBox">
            <rect width="1" height="1" fill="url(#clash-aura)" />
          </mask>
          <g id="clash-light">
            <circle r="31" fill="currentColor" opacity=".58" mask="url(#clash-glow)" />
            <path fill="#fffde8" d="M0-10Q.6-.5 7.6 0Q.6.6 0 10Q-.6.6-7.6 0Q-.6-.5 0-10" />
          </g>
          {Object.entries({ paper: "#66edff", rock: "#c4a0ff", scissors: "#ffa646" }).map(([id, color]) => (
            <radialGradient key={id} id={`clash-${id}`}>
              <stop stopColor={color} stopOpacity=".6" />
              <stop offset=".46" stopColor={color} stopOpacity=".25" />
              <stop offset="1" stopColor={color} stopOpacity="0" />
            </radialGradient>
          ))}
        </defs>
        <g className="clash-mist" strokeLinecap="round">
          {mist.map((d, i) => <path key={i} d={d} stroke={i ? "#95daff" : "#ffe7c0"}
            strokeWidth={1 + i * .6} opacity={.27 + .07 * i} />)}
        </g>
        <g className="clash-depth">
          {Array.from({ length: 96 }, (_, i) => {
            const x = i * 337 % 1280, y = 10 + i * i * 97.31 % 456;
            if (Math.hypot(x - 142, y - 85) < 60) return null;
            return <use key={i} href="#clash-light" color={i % 3 ? "#aadfff" : "#ffd795"}
              transform={`translate(${x} ${y}) scale(${.18 + (i * 19 % 11) * .056})`}
              style={{ animationDelay: `${-i * .23}s` }} />;
          })}
        </g>
        {constellations.map((stars, index) => {
          const side = index === 4 ? "both" : index % 2 ? "legendary" : "player";
          const lit = side === "both" || outcome === "draw" || side === outcome;
          return (
            <g key={index} className="clash-chain" data-lit={lit} data-side={side}>
              <polyline points={stars.join(" ")} fill="none" stroke="#b5deff" strokeWidth="1.25" opacity=".46" />
              {lit && <polyline points={stars.join(" ")} fill="none" stroke="#fff2c6" strokeWidth="1.25" pathLength="1" />}
              {stars.map(([x, y], i) => (
                <g key={x} transform={`translate(${x} ${y})`}>
                  <use href="#clash-light" transform={`scale(${i % 3 === 1 ? 1 : .65})`} />
                </g>
              ))}
            </g>
          );
        })}
        <g transform={`translate(${impactX} 296)`}>
          {[0, 1].map(i => (
            <circle key={i} className="clash-ring" r="690" fill="none" stroke="#bbe9ff"
              style={{ animationDelay: `${i * 90}ms` }} />
          ))}
        </g>
      </svg>
    </>
  );
}
