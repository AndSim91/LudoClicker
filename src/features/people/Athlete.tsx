import { DirectedLight } from "./AthleteLights";
import { ATHLETE_HEAD_R, ATHLETE_INK, type AthleteShape } from "./athleteShape";

/**
 * The game's stick athlete drawn still, for scenes and pictures (the roll-up,
 * the events). The Arena final and the gym animate the same figure (Fighter).
 */
export function Athlete({ shape, saber, ink = ATHLETE_INK }: { shape: AthleteShape; saber?: string; ink?: string }) {
  return (
    <g>
      {shape.tail ? <path d={shape.tail} fill="none" stroke={ink} strokeWidth={3.6} strokeLinecap="round" /> : null}
      <circle cx={shape.head[0]} cy={shape.head[1]} r={ATHLETE_HEAD_R} fill={ink} />
      <path d={shape.d} fill="none" stroke={ink} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" />
      {shape.blade && saber && <DirectedLight kind="long" line={shape.blade} color={saber} />}
    </g>
  );
}
