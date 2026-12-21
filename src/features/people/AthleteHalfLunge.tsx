import type { CSSProperties } from "react";
import { AthleteArm, AthleteHead, AthleteTop } from "./AthleteFigure";
import { ProfileHair } from "./AthleteHair";
import { SportLight } from "./AthleteLights";
import { DRILL_MS, type AthleteProfile } from "./athleteMotion";
import { POSES } from "./athletePoses";
import type { Point } from "./athleteShape";
import type { AthleteUniform } from "./athleteUniform";
import { LudoLogo, Uniform } from "./instructorUniform";
import "../../styles/half-lunge.css";

const place = ([x, y]: Point, degrees = 0) =>
  `translate(${x.toFixed(3)}px, ${y.toFixed(3)}px) rotate(${degrees.toFixed(3)}deg)`;
const segment = (a: Point, b: Point) => place(a, Math.atan2(a[0] - b[0], b[1] - a[1]) * 180 / Math.PI);

function transforms(p: ReturnType<typeof POSES.halfLunge>) {
  return {
    rearThigh: segment(p.rear.hip, p.rear.knee),
    rearShin: segment(p.rear.knee, p.rear.foot),
    rearFoot: place(p.rear.foot),
    frontThigh: segment(p.front.hip, p.front.knee),
    frontShin: segment(p.front.knee, p.front.foot),
    frontFoot: place(p.front.foot, (p.front.foot[1] - 149) * 5),
    torso: `${place(p.pelvis, p.lean)} translateY(-128px)`,
    balance: place([-5.5, 107], p.balance),
    sleeve: segment(p.shoulder, p.elbow),
    forearm: segment(p.elbow, p.grip),
    sword: place(p.grip, p.angle),
  };
}

// Cinematica calcolata una sola volta. Il browser interpola le articolazioni
// sullo stesso ritmo, senza un aggiornamento React per ogni fotogramma.
const beats = {
  guard: POSES.halfLunge({ arm: 0, weight: 0, step: 0, angle: 12 }),
  raise: POSES.halfLunge({ arm: 0, weight: 0, step: 0, angle: -22, parry: .55 }),
  cut: POSES.halfLunge({ arm: .42, weight: .14, step: 0, angle: 72 }),
  block: POSES.halfLunge({ arm: 0, weight: 0, step: 0, angle: -42, parry: 1 }),
  extend: POSES.halfLunge({ arm: .78, weight: .05, step: 0, angle: 79 }),
  stride: POSES.halfLunge({ arm: .97, weight: .53, step: .58, lift: 2, angle: 86 }),
  reach: POSES.halfLunge({ arm: 1, weight: 1, step: 1, angle: 87 }),
  recover: POSES.halfLunge({ arm: .85, weight: .45, step: .59, lift: 1, angle: 75 }),
};
const frames = Object.entries(beats).map(([name, pose]) => [name, transforms(pose)] as const);
function joint(name: keyof ReturnType<typeof transforms>) {
  return Object.fromEntries(frames.map(([beat, values]) => [`--hl-${beat}`, values[name]])) as CSSProperties;
}
const parts = {
  rearThigh: joint("rearThigh"), rearShin: joint("rearShin"), rearFoot: joint("rearFoot"),
  frontThigh: joint("frontThigh"), frontShin: joint("frontShin"), frontFoot: joint("frontFoot"),
  torso: joint("torso"), balance: joint("balance"), sleeve: joint("sleeve"),
  forearm: joint("forearm"), sword: joint("sword"),
};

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
      <g className="hl-joint" style={parts.sword}>
        <SportLight hilt={profile?.hilt} kind="long" x={0} y={0} angle={0} color={color} />
      </g>
    </g>
  );
}
