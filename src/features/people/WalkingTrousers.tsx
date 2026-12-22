import { memo } from "react";
import { LudoLogo } from "./instructorUniform";

export type Footwork = (side: number) => {
  shift: number; lift: number; depth?: number; hip?: number; kneeOffset?: number; roll?: number;
};
type Gait = { step: number; walking: number } | { feet: Footwork };

/** Passo visto di fronte. La gamba in appoggio resta a terra mentre
 * l'altra accorcia la falcata, piega il ginocchio e solleva il piede. */
export const WalkingTrousers = memo(function WalkingTrousers({ stance, ...gait }: { stance: number } & Gait) {
  return [1, -1].map((side) => {
    const foot = "feet" in gait ? gait.feet(side) : undefined;
    const { step, walking } = "walking" in gait ? gait : { step: 0, walking: 0 };
    const lift = foot?.lift ?? Math.max(0, side * Math.sin(step)) * walking;
    const sole = 150 + (foot?.depth ?? 0) - walking * 2.4 * (1 + side * Math.cos(step)) - 2.5 * lift;
    const ankle = side * (stance + .6) + (foot?.shift ?? -side * 1.65 * lift);
    const hip = foot?.hip ?? side * 3;
    const knee = (hip + ankle) / 2 + (foot?.kneeOffset ?? side * (lift * 2 + .24));
    const y = 128 + (sole - 129) * .53;
    return (
      <g key={side} strokeLinejoin="round">
        <path d={`M${hip - 3.8} 126h7.6L${knee + 3.55} ${y} ${ankle + 4} ${sole - 1}h-8L${knee - 3.55} ${y}Z`}
          fill={side === 1 ? "#17161c" : "#211f25"} stroke="#100e1a" strokeWidth=".55" />
        <path d={`M${hip + side * 3.1} 129L${knee + side * 3.1} ${y} ${ankle + side * 3.52} ${sole - 1}`}
          stroke="#9193a0" strokeWidth=".28" fill="none" />
        <g transform={`translate(${ankle} ${sole}) rotate(${foot?.roll ?? side * 8.6 * lift})`}>
          <path d="M-3.6 -1H3.5L4.1 .7L2.7 1H-3.5Z" fill="#f8f6ec" stroke="#727383" strokeWidth=".22" />
          <path d="M-3 -2h6" stroke="#a7a5a9" strokeWidth=".32" strokeDasharray=".5 .5" />
          {side === -1 && foot?.roll === undefined && <LudoLogo x={.65} y={-6} h={7.2} angle={8} />}
        </g>
        {side === -1 && foot?.roll !== undefined &&
          <LudoLogo x={(ankle + knee) / 2} y={sole - 6} h={7.2} angle={Math.atan2(knee - ankle, sole - y) * 180 / Math.PI} />}
      </g>
    );
  });
});
