import type { CSSProperties } from "react";
import { AthleteArm, AthleteHead, AthleteTop } from "./AthleteFigure";
import { ProfileHair } from "./AthleteHair";
import { SportLight } from "./AthleteLights";
import { DRILL_MS, type AthleteProfile } from "./athleteMotion";
import { parts } from "./halfLungeAnimation";
import type { AthleteUniform } from "./athleteUniform";
import { LudoLogo, Uniform } from "./instructorUniform";
import "../../styles/half-lunge.css";

function Leg({ front = false }: { front?: boolean }) {
  return (
    <g fill={front ? "#24222a" : "#16161d"} stroke="#606374" strokeWidth=".55" strokeLinejoin="round">
      <g className="hl-joint" style={front ? parts.frontThigh : parts.rearThigh}>
        <path d="M-4.8 -1H5L4 12Q0 17 -4 12Z" />
      </g>
      <g className="hl-joint" style={front ? parts.frontShin : parts.rearShin}>
        <path d="M-4 0Q0 -5 4 0L4.6 11.6H-4.5Z" />
        <path d="M-4 10H4" strokeDasharray="1 1" />
        {front && <LudoLogo x={0} y={5} h={8} />}
      </g>
      <g className="hl-joint" style={front ? parts.frontFoot : parts.rearFoot}>
        <rect x={front ? -3.2 : -5} y="-.4" width="8.5" height="2.7" rx="1.2" fill="#eef3f6" stroke="none" />
      </g>
    </g>
  );
}

/** Allenamento a una mano. Le righe di allievi specchiano il movimento di chi guida. */
export function AthleteHalfLunge({ x, facing, color, uniform, tunic, delay, profile }: {
  profile?: AthleteProfile;
  x: number; facing: 1 | -1; color: string; uniform: AthleteUniform; tunic?: string; delay: number;
}) {
  return (
    <g className="athlete-half-lunge" transform={`translate(${x} 0) scale(${facing} 1)`}
      style={{ "--drill": `${DRILL_MS[2]}ms`, "--hl-delay": `${delay}s` } as CSSProperties}>
      <Leg />
      <Leg front />
      <g className="hl-joint" style={parts.torso}>
        <ProfileHair at={[0, 96]} facing={1} profile={profile} />
        <g className="hl-joint" style={parts.balance}>
          <AthleteArm arm={[[0, 0], [0, 9.6], [3, 18.6]]} uniform={uniform} back />
        </g>
        {tunic ? <Uniform x={0} f={1} color={tunic} freeArm={false} /> :
          <AthleteTop x={0} uniform={uniform} facing={1} />}
        <AthleteHead at={[0, 96]} hair={profile?.hair} uniform={uniform} />
      </g>
      <g className="hl-joint" style={parts.sleeve}>
        <AthleteArm arm={[[0, 0], [0, 9.6], [0, 19.2]]} uniform={uniform} part="upper" />
      </g>
      <g className="hl-joint" style={parts.forearm}>
        <AthleteArm arm={[[0, -9.6], [0, 0], [0, 9.6]]} uniform={uniform} part="lower" />
      </g>
      <g className="hl-joint" data-lesson-cycle="" style={parts.sword}>
        <SportLight hilt={profile?.hilt} kind="long" x={0} y={0} angle={0} color={color} />
      </g>
    </g>
  );
}
