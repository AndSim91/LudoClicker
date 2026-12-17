import { SportLight } from "../people/AthleteLights";
import type { CSSProperties } from "react";
import { POSES } from "../people/athletePoses";
import { ATHLETE_HEAD_R } from "../people/athleteShape";
import { TEAM_COLORS } from "../tournaments/cthulhuPresentation";

// Tre coppie, dal fondo del cerchio al primo piano. Le due metà sono speculari.
const pairs = [
  { x: 31, y: -31, size: .94, lift: -15, delay: 0 },
  { x: 62, y: 0, size: 1, lift: -34, delay: .16 },
  { x: 37, y: 28, size: 1.06, lift: -64, delay: .32 },
];
const meetY = -48;

function SalutingAthlete({ pair, side, color }: {
  pair: typeof pairs[number]; side: -1 | 1; color: string;
}) {
  const { x, y, size, lift, delay } = pair;
  const pose = POSES.salute(x / size, (meetY - y) / size, lift);
  const style = {
    "--enter-x": `${side * x * 2.8}px`, "--enter-y": `${y * 1.95}px`, "--delay": `${delay}s`,
    "--lift": `${lift}deg`, "--aim": `${pose.aim}rad`,
    "--reach": pose.reach,
    color,
  } as CSSProperties;
  return (
    <g transform={`translate(${side * x} ${y})`} style={style}>
      <g className="salute-athlete">
        <ellipse rx="15" ry="3.2" fill="#010a20" opacity=".8" />
        <g transform={`scale(${-side * size} ${size}) translate(0 -150)`}>
          <g className="gym-fighter salute-body">
            <g className="salute-legs">
              {pose.legs.map((d) => <path key={d} d={d} />)}
            </g>
            <g className="salute-torso">
              <circle cx={pose.head[0]} cy={pose.head[1]} r={ATHLETE_HEAD_R} />
              <path d={pose.torso} />
              <g transform={`translate(0 ${pose.shoulder})`}>
                <g className="salute-arm">
                  <path d={`M0 0L${pose.hx} ${pose.hy}`} />
                  <g transform={`translate(${pose.hx} ${pose.hy})`}>
                    <g className="salute-weapon"><SportLight kind="long" x={0} y={0} angle={90} color={color} /></g>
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
