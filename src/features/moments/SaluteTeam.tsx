import { useId, type CSSProperties } from "react";
import { AthleteFigure } from "../people/AthleteFigure";
import { BladeScale, SportLight } from "../people/AthleteLights";
import { saluteStep, type SaluteMember } from "./saluteFormation";

function SalutingAthlete({ member, time }: { member: SaluteMember; time: number }) {
  const id = useId();
  const { side, profile, color } = member;
  const { x, y, size, pose, hand, angle, feet, opacity, bend, lit } = saluteStep(member, time);
  return (
    <g className="salute-athlete" opacity={opacity} style={{ "--salute-lit": lit } as CSSProperties}
      transform={`scale(${side} 1) translate(${x} ${y}) scale(${size})`}>
      <ellipse rx="17" ry="3" opacity=".8" fill="#030b1a" />
      <ellipse cx="9" rx="26" ry="4" fill={color} opacity={.13 * lit} />
      <use href={`#${id}`} transform="scale(1 -.27)" opacity=".15" />
      <g id={id} transform="translate(0 -150)">
        <AthleteFigure x={0} facing={1} shape={pose} uniform={profile.uniform} gender={profile.gender} hair={profile.hair} feet={feet} bend={bend}>
          <BladeScale scale={size}>
            <SportLight hilt={profile.hilt} kind="long" x={hand[0]} y={hand[1]} angle={angle} color={color} off={!lit} />
          </BladeScale>
        </AthleteFigure>
      </g>
    </g>
  );
}

export function SaluteTeam({ team, time }: { team: SaluteMember[]; time: number }) {
  return [0, 5, 1, 4, 2, 3].map(i => <SalutingAthlete key={i} member={team[i]} time={time} />);
}
