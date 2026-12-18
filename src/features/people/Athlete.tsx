import { DirectedLight } from "./AthleteLights";
import { ATHLETE_HEAD_R, ATHLETE_INK, type AthleteShape } from "./athleteShape";

/** Nelle scene in silhouette il colore e il tratto sono quelli della palestra. */
export function AthleteSilhouette({ head: [x, y], d, ink }: Pick<AthleteShape, "head" | "d"> & { ink?: string }) {
  return (
    <>
      <circle cx={x} cy={y} r={ATHLETE_HEAD_R} fill={ink} />
      <path d={d} stroke={ink} fill="none" strokeWidth={ink ? 6 : undefined} strokeLinecap="round" strokeLinejoin="round" />
    </>
  );
}

/**
 * The game's stick athlete drawn still, for scenes and pictures (the roll-up,
 * the events). The Arena final and the gym animate the same figure (Fighter).
 */
export function Athlete({ shape, saber, ink = ATHLETE_INK }: { shape: AthleteShape; saber?: string; ink?: string }) {
  return (
    <g>
      {shape.tail ? <path d={shape.tail} fill="none" stroke={ink} strokeWidth={3.6} strokeLinecap="round" /> : null}
      <AthleteSilhouette head={shape.head} d={shape.d} ink={ink} />
      {shape.blade && saber && <DirectedLight kind="long" line={shape.blade} color={saber} />}
    </g>
  );
}
