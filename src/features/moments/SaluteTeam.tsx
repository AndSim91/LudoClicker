import type { CSSProperties } from "react";
import { athleteWalk, ATHLETE_HEAD_R } from "../people/athleteShape";
import { TEAM_COLORS } from "../tournaments/cthulhuPresentation";

// Tre coppie, dal fondo del cerchio al primo piano. Le due metà sono speculari.
const pairs = [
  { x: 31, y: -31, size: .94, lift: -15, delay: 0 },
  { x: 62, y: 0, size: 1, lift: -34, delay: .16 },
  { x: 37, y: 28, size: 1.06, lift: -64, delay: .32 },
];
const walk = athleteWalk(0, 1);
const meetY = -48;

function SalutingAthlete({ pair, side, color }: {
  pair: typeof pairs[number]; side: -1 | 1; color: string;
}) {
  const { x, y, size, lift, delay } = pair;
  // La spalla è 40 unità sopra i piedi. Ruotano insieme braccio e mano,
  // poi la lama passa di poco oltre il centro, alla stessa quota per tutti.
  const angle = lift * Math.PI / 180;
  const dx = x / size - (14 * Math.cos(angle) - 6 * Math.sin(angle));
  const dy = (meetY - y) / size + 40 - (14 * Math.sin(angle) + 6 * Math.cos(angle));
  const style = {
    "--enter-x": `${side * x * 2.8}px`, "--enter-y": `${y * 1.95}px`, "--delay": `${delay}s`,
    "--lift": `${lift}deg`, "--aim": `${Math.atan2(dy, dx) - angle}rad`,
    "--reach": (Math.hypot(dx, dy) + 8) / 40,
    color,
  } as CSSProperties;
  return (
    <g transform={`translate(${side * x} ${y})`} style={style}>
      <g className="salute-athlete">
        <ellipse rx="15" ry="3.2" fill="#010a20" opacity=".8" />
        <g transform={`scale(${-side * size} ${size}) translate(0 -150)`}>
          <g className="gym-fighter salute-body">
            <g className="salute-legs">
              {walk.legs.map((d) => <path key={d} d={d} />)}
            </g>
            <g className="salute-torso">
              <circle cx={walk.head[0]} cy={walk.head[1]} r={ATHLETE_HEAD_R} />
              <path d="M0 104V128 M0 110L-6 119L-4 125" />
              <g transform="translate(0 110)">
                <g className="salute-arm">
                  <path d="M0 0L14 6" />
                  <g transform="translate(14 6)">
                    <line className="gym-saber" x2="40" />
                  </g>
                </g>
              </g>
            </g>
          </g>
        </g>
      </g>
    </g>
  );
}

export function SaluteTeam() {
  return (
    <>
      {pairs.flatMap((pair, i) => ([-1, 1] as const).map((side) => (
        <SalutingAthlete key={`${i}-${side}`} pair={pair} side={side} color={TEAM_COLORS[side < 0 ? i : 5 - i]} />
      )))}
      <g transform={`translate(0 ${meetY})`}>
        <circle className="salute-pulse" fill="none" stroke="#fff1bc" strokeWidth="1.5" r="13" />
        <path className="salute-star" d="M0-12L2-2L11 0L2 2L0 12L-2 2L-11 0L-2-2Z" fill="#fffbed" />
      </g>
    </>
  );
}
