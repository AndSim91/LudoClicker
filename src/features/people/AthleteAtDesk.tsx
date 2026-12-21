import { useId, type ReactNode } from "react";
import { defaultSceneHair } from "../../content/athleteLooks";
import { AthleteArm, AthleteHead, AthleteTop } from "./AthleteFigure";
import type { AthleteProfile } from "./athleteMotion";
import { AthleteHair } from "./AthleteHair";
import { DESK_ARM } from "./typingPose";

function DeskArm({ profile, side }: { profile: AthleteProfile; side: "near" | "far" }) {
  const upper = DESK_ARM.upper / DESK_ARM.widthScale;
  const lower = DESK_ARM[side] / DESK_ARM.widthScale;
  const props = { uniform: profile.uniform, back: side === "far" };
  return (
    <g>
      <g data-joint={side + "-wrist"}>
        <AthleteArm
          {...props}
          arm={[
            [0, -lower],
            [0, 0],
            [0, lower],
          ]}
          part="lower"
        />
      </g>
      <g data-joint={side + "-top"}>
        <AthleteArm
          {...props}
          arm={[
            [0, 0],
            [0, upper],
            [0, 2 * upper],
          ]}
          part="upper"
        />
      </g>
    </g>
  );
}

export function AthleteAtDesk({ profile, headgear, children }: {
  profile: AthleteProfile;
  headgear?: ReactNode;
  /** Piano di lavoro fra le due braccia. La manica in primo piano passa sopra gli attrezzi. */
  children?: ReactNode;
}) {
  const rim = useId();
  const hair = profile.hair ?? defaultSceneHair(profile.gender);
  return (
    <g className="athlete-at-desk" data-gender={profile.gender} strokeLinecap="round" strokeLinejoin="round">
      <defs>
        <linearGradient id={rim}>
          <stop stopColor="#ffbf68" />
          <stop offset=".4" stopColor="#537b89" />
          <stop offset=".77" stopColor="#589eb8" />
          <stop offset="1" stopColor="#b2ffff" />
        </linearGradient>
      </defs>
      <path d="M-41 6L-24 -17H54L102 3L112 50H56L49 31H-18Z" fill="#171c2a" stroke="#516174" strokeWidth="2.6" />
      <path d="M43 19L77 21L84 50L94 50L89 14Z" fill="#0b1222" />
      <DeskArm profile={profile} side="far" />
      <g data-joint="torso">
        <AthleteTop x={0} uniform={profile.uniform} facing={1} />
        <path d="M-5 104Q-7 106 -6.5 115" stroke="#ffc172" strokeWidth=".54" fill="none" />
        <path d="M4.6 104Q6.6 106 6.4 116" stroke="#82ddf0" strokeWidth=".48" fill="none" />
        <g data-joint="head">
          <g data-joint="hair">
            <AthleteHair gender={profile.gender} hair={hair} uniform={profile.uniform} />
          </g>
          <AthleteHead at={[0, 96]} hair={hair} uniform={profile.uniform} rim={`url(#${rim})`} />
          <path d="M-6 93Q-5 90 -1 89.5" stroke="#ffdfa0" fill="none" strokeWidth=".32" />
          <path d="M6.3 93.6Q7.5 98 4.5 101" stroke="#bafcff" fill="none" strokeWidth=".38" />
          {headgear}
        </g>
      </g>
      {children}
      <DeskArm profile={profile} side="near" />
    </g>
  );
}
