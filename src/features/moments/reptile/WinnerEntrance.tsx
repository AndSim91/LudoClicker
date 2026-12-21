import { AthleteFigure } from "../../people/AthleteFigure";
import { SportLight } from "../../people/AthleteLights";
import { HILT_FRONT, LIGHT_LENGTH } from "../../people/athleteEquipment";
import { POSES } from "../../people/athletePoses";
import { ease, phase } from "../../people/sceneMotion";
import type { Winner } from "./winners";

const track = (d: number) => ({ x: 219 + 61 * d, y: 428 + 68 * d, size: 2.72 + 1.59 * d });
const freeArm = POSES.standRelaxed().arms[0];

export function WinnerEntrance({ time, side, winner }: { time: number; side: -1 | 1; winner: Winner }) {
  const t = time - (side === 1 ? .13 : 0);
  const stride = POSES.walkForward(phase(.02, 2.36, t), track, 4, side);
  const lift = ease(2.94, 4.16, t);
  const { pose, hand, angle } = POSES.raiseWalkingBlade(stride, winner.form, ease(2.12, 2.81, t), lift, freeArm);
  const lit = ease(3.3, 3.8, t);
  const extent = HILT_FRONT.long + (LIGHT_LENGTH.long - HILT_FRONT.long) * lit;
  const sway = -stride.weight * 4 + 1.7 * stride.swing + 1.6 * Math.sin(time * 5) * (1 - lift);
  const { x, y, size } = stride;
  return (
    <g className="reptile-winner" transform={`translate(${600 + side * x} ${y}) scale(${side * size} ${size})`} opacity={ease(0, .63, t)}>
      <ellipse rx="23" ry="3" fill="#030f10" opacity=".58" />
      {[-1, 1].map(s => {
        const foot = stride.feet(s);
        return <ellipse key={s} cx={s * 9.6 + foot.shift} cy={.45 + foot.depth}
          rx="6.2" ry="1.25" fill="#010810" opacity={.75 - .55 * foot.lift} />;
      })}
      <g transform="translate(0 -150)">
        <SportLight hilt={winner.hilt} kind="long" x={hand[0]} y={hand[1]} angle={angle} color={winner.color} off={!lit} extent={extent} />
        <AthleteFigure uniform={winner.uniform} gender={winner.gender ?? (side < 0 ? "female" : "male")}
          hair={winner.hair} facing={1} x={0} shape={pose} feet={stride.feet} />
        <g transform={`translate(0 103) rotate(${sway})`}>
          <path d="M-5 0L0 10" stroke="#1eb4a3" strokeWidth="1.85" />
          <path d="M5 0L0 10" stroke="#e6414d" strokeWidth="1.85" />
          <circle cy="11" r="3.15" fill="url(#rt-gold)" stroke="#ffc46e" strokeWidth=".45" />
          <circle cy="11" r="2.28" fill="#c17d24" stroke="#864319" strokeWidth=".28" />
          <path d="M-1.6 12.1L0 9L1.6 12.1L0 11.6Z" fill="#fffbc2" />
        </g>
      </g>
    </g>
  );
}
