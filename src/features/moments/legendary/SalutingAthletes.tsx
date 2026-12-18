import { useId } from "react";
import { AthleteArms, AthleteHead, AthleteTop } from "../../people/AthleteFigure";
import { BladeScale, SportLight } from "../../people/AthleteLights";
import { HILT_FRONT, LIGHT_LENGTH } from "../../people/athleteEquipment";
import type { AthleteProfile } from "../../people/athleteMotion";
import { ATHLETE_INK, ponytail } from "../../people/athleteShape";
import { SALUTE_BLACK, type AthleteUniform } from "../../people/athleteUniform";
import { Trousers } from "../../people/instructorUniform";
import { WalkingTrousers } from "../../people/WalkingTrousers";
import { ease, pulse } from "../../people/sceneMotion";
import { arrivalPose, escortPose } from "./arrivalMotion";

type Pose = ReturnType<typeof arrivalPose> | ReturnType<typeof escortPose>;
const ROWS = [
  { offset: 292, feet: 402, size: 2.59 },
  { offset: 433, feet: 501, size: 3.74 },
  { offset: 569, feet: 646, size: 5.16 },
];

function Torso({ pose, uniform }: { pose: Pose; uniform: AthleteUniform }) {
  return (
    <AthleteArms shape={pose} uniform={uniform}>
      <path d="M0 100V106" stroke={ATHLETE_INK} strokeWidth="5" />
      <AthleteTop x={0} facing={1} uniform={uniform} />
      <AthleteHead at={[0, 96 + pose.nod]} />
    </AthleteArms>
  );
}

function Sword({ pose, color, size }: { pose: Pose; color: string; size: number }) {
  const extent = HILT_FRONT.long + (LIGHT_LENGTH.long - HILT_FRONT.long) * pose.lit;
  return (
    <BladeScale scale={size} reference={ROWS[1].size}>
      <SportLight kind="long" x={pose.hand[0]} y={pose.hand[1]} angle={pose.angle}
        extent={extent} off={!pose.lit} twoHands={pose.joined} color={color} gripBands={"walking" in pose} />
    </BladeScale>
  );
}

export function Escort({ t, secret }: { t: number; secret: boolean }) {
  return ROWS.map(({ offset, feet, size }, row) => [-1, 1].map((side, i) => {
    const index = row * 2 + i;
    const pose = escortPose(t, index, secret);
    return (
      <g key={index} className="lg-escort" transform={`translate(${640 + side * offset} ${feet}) scale(${-side * size} ${size})`}>
        <ellipse rx="17" ry="3" fill="#020716" opacity=".7" />
        <path d="M-10 0H7L-13 21L-42 33Z" fill="#030b19" opacity=".54" />
        <g transform="translate(0 -150)">
          <Trousers x={0} stance={pose.stance} />
          <Torso pose={pose} uniform={SALUTE_BLACK} />
          <g opacity={pose.glow}>
            <Sword pose={pose} size={size} color={secret ? "#d8eaff" : "#68ceff"} />
          </g>
        </g>
      </g>
    );
  }));
}

export function Arrival({ t, secret, profile, color, tail }: {
  t: number; secret: boolean; profile: AthleteProfile; color: string; tail: boolean;
}) {
  const id = useId();
  const pose = arrivalPose(t, profile.form);
  const x = 640 - (secret ? 65 : 34) * ease(2.3, 4.16, t) + pose.stride * 6.39;
  const y = 543 + 118.215 * (pose.progress - 1);
  const scale = 1.065 * (2.57 + pose.progress * 2.15);
  const torso = `translate(0 ${pose.lift - 150}) rotate(${pose.lean} 0 128)`;
  const ignition = pulse(1.98, 2.21, 2.26, 2.78, t);
  const tailAngle = -4.6 + 8 * Math.sin(pose.step - .51) * pose.walking - 12.6 * pulse(3.67, 4.2, 4.22, 4.76, t);
  return (
    <g className="lg-arrival" data-form={profile.form} transform={`translate(${x} ${y}) scale(${scale})`}
      opacity={ease(1.4, 2.47, t)}>
      <defs>
        <g id={id}>
          <g transform="translate(0 -150)"><WalkingTrousers {...pose} /></g>
          <g transform={torso}>
            {tail && (
              <g transform={`rotate(${tailAngle} -4 92)`} fill="none" strokeLinecap="round">
                <path d={ponytail(0, 1)} stroke="#c0a376" strokeWidth="5.65" />
                <path d={ponytail(0, 1)} stroke={ATHLETE_INK} strokeWidth="5.25" />
                <path d="M-6 92l-2.4 2" stroke="#ffbe5c" strokeWidth="1.3" />
              </g>
            )}
            <Torso pose={pose} uniform={profile.uniform} />
          </g>
        </g>
      </defs>
      <use href={`#${id}`} transform="matrix(1.32 0 -.17 -.83 0 0)" opacity=".29" filter="brightness(.1)" />
      <ellipse rx="25" ry="3" fill="url(#lg-shadow)" />
      <use href={`#${id}`} style={{ filter: `brightness(${.08 + .92 * ease(2.42, 4.1, t)}) drop-shadow(0 0 1.5px var(--lg-rim))` }} />
      <g transform={torso}>
        <ellipse cx={pose.tip[0]} cy={pose.tip[1]} rx="9" ry="9" fill="url(#lg-glow)" opacity={pose.lit * .54} />
        <Sword pose={pose} size={scale} color={color} />
        <g transform={`translate(${pose.hand.join(" ")})`} opacity={ignition}>
          <ellipse rx="100" ry="2" fill="url(#lg-flare)" />
          <ellipse rx="11" ry="14" fill="url(#lg-flare)" />
        </g>
      </g>
    </g>
  );
}
