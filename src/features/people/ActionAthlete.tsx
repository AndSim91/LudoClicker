import { DirectedLight, SportLight } from "./AthleteLights";
import { AthleteSilhouette } from "./Athlete";
import { AthleteFigure } from "./AthleteFigure";
import { POSES } from "./athletePoses";
import type { AthleteProfile } from "./athleteMotion";
import type { GestureFrame as Pose } from "./armedGesture";


function Arms({ pose }: { pose: Pose }) {
  const { tilt, dip, hand, other, strength } = pose;
  const x = tilt / 2;
  const y = 108 + dip;
  if (!other) {
    return (
      <path d={`M${x} ${y}L-10 ${y + 6}L${-14 - strength * 7} ${y + 12 - strength * 15}
        M${x} ${y}L${(x + hand.x) / 2} ${hand.y + 1 + dip * .7}L${hand.x} ${hand.y}`} />
    );
  }
  const raised = Math.max(0, Math.min(1, (110 - other.y) / 20));
  const farElbow = (x + other.x) / 2 - 9 + 8 * raised;
  const nearElbow = (x + hand.x) / 2 + 5 + 6 * raised;
  return (
    <>
      <path d={`M${x - 3} ${y}L${farElbow} ${(y + other.y) / 2 + 8}L${other.x} ${other.y}
        M${x + 2} ${y}L${nearElbow} ${(y + hand.y) / 2 + 6}L${hand.x} ${hand.y}`} />
      <line x1={hand.x} y1={hand.y} x2={other.x} y2={other.y} stroke="currentColor" strokeWidth="2" />
      <circle className="seal-grip" cx={other.x} cy={other.y} r="3.6" />
    </>
  );
}

export function ActionAthlete({ pose, saber, className, profile, alternate = false }: {
  pose: Pose; saber: string; className?: string; profile?: AthleteProfile & { id: string }; alternate?: boolean;
}) {
  const { step, tip, tilt, dip, strength, trail, hand, jump } = pose;
  const equipped = profile && POSES.armedGesture(pose, profile, alternate);
  const hip = 128 + dip;
  const foot = 9 + strength * 7;
  const stride = step ? Math.sin(strength * Math.PI) : 0;
  const frontLift = Math.max(0, 1 - strength * 1.6) * stride * 9;
  const backLift = Math.max(0, strength * 1.6 - .6) * stride * 9;
  return (
    <g transform={`translate(${step + (equipped?.advance ?? 0)} 0)`} color={saber} className={className} data-athlete={profile?.id}>
      <ellipse cx={-tilt} cy="151" rx={(foot + 12) * (1 - jump * .44)} ry="3" fill="#02111e" opacity={1 - jump * .65} />
      <g transform={`translate(0 ${-jump * 29})`}>
        <g transform={equipped && `translate(${equipped.target.x} ${tip.y}) scale(${equipped.ratio}) translate(${-tip.x} ${-tip.y})`}>
        {trail && <path d={trail} fill="currentColor" fillOpacity=".42" stroke="currentColor" strokeWidth=".7" />}
        {pose.edge && <path d={pose.edge} stroke="#fff9da" opacity=".8" strokeWidth="1.25" />}
        </g>
        {profile && equipped ? (
          <AthleteFigure x={0} facing={1} shape={equipped.shape} {...profile}
            feet={side => ({
              shift: side * stride * 4, lift: side > 0 ? frontLift / 3 + jump * 4 : backLift / 3 + jump * 3,
              kneeOffset: side * (stride * 2 + jump * 5), roll: side * (stride * 16 + jump * 22),
            })}>
            <DirectedLight hilt={profile.hilt} kind={equipped.kind} line={equipped.blade} color={saber} projected twoHands={equipped.shape.joined} />
            {equipped.kind === "dual" && <SportLight hilt={profile.hilt} kind="dual" x={-13} y={118 - 8 * strength} angle={-39} color={saber} />}
          </AthleteFigure>
        ) : <g className="gym-fighter">
          <AthleteSilhouette head={[tilt, 96 + dip]} d={`M${tilt} ${103 + dip}L${-tilt} ${hip}
            L${foot * .6 + dip + jump * 7} ${hip + 8 - jump * 7}L${foot + stride * 5} ${150 - frontLift - jump * 11}
            M${-tilt} ${hip}L${-foot * .72 - jump * 4} ${hip + 11}L${-foot - 2 - stride * 4 - jump * 12} ${150 - backLift - jump * 9}`} />
          <Arms pose={pose} />
          <DirectedLight kind="long" line={[hand.x, hand.y, tip.x, tip.y]} color={saber} projected />
          {pose.other && <circle className="seal-grip" cx={hand.x} cy={hand.y} r="3.6" />}
        </g>}
      </g>
    </g>
  );
}
