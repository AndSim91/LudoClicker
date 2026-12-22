import { AthleteFigure } from "./AthleteFigure";
import { SportLight } from "./AthleteLights";
import type { AthleteProfile } from "./athleteMotion";
import type { SwordPose } from "./longSwordPose";

/** Le pose sono locali. Il passo è già incluso nella posizione della coppia. */
export function LongSwordFigure({ pose, profile, color, x, facing }: {
  pose: SwordPose; profile: AthleteProfile; color: string; x: number; facing: 1 | -1;
}) {
  const { shape, feet, lean, angle, extent } = pose;
  const [hx, hy] = shape.blade;
  const visible = shape.frontal ? { ...shape, arms: [shape.arms[1], shape.arms[0]] } : shape;
  const light = <SportLight kind="long" x={hx} y={hy} angle={angle - lean} extent={extent}
    hilt={profile.hilt} twoHands={shape.joined} gripBands color={color} />;
  return (
    <g className="long-sword-figure" transform={`translate(${x} 0) scale(${facing} 1)`}>
      {pose.behind && <g transform={`rotate(${lean} 0 127)`}>{light}</g>}
      <AthleteFigure x={0} facing={1} shape={visible} uniform={profile.uniform}
        gender={profile.gender} hair={profile.hair} feet={feet} bend={lean}>
        {!pose.behind && light}
      </AthleteFigure>
    </g>
  );
}
