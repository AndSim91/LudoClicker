import { useEffect, useRef, useState } from "react";
import { FORM_MOTION } from "./athleteMotion";
import type { MemberProfile } from "./memberProfile";
import { PresentationFigure } from "./PresentationFigure";
import { ease, playScene } from "./sceneMotion";
import { useOnScreen } from "./useOnScreen";

export function AppearancePreview({ profile }: { profile: MemberProfile }) {
  const [ref, visible] = useOnScreen();
  const [time, setTime] = useState(0);
  const progress = useRef({ time: 0 });
  useEffect(() => playScene(visible, progress.current, setTime, 1), [visible]);
  const breath = Math.sin(time * Math.PI * 1000 / FORM_MOTION[profile.form].guard.ms);
  return (
    <div className="look-preview" ref={ref} aria-hidden="true">
      <div className="look-beam" />
      <div className="look-stage" />
      <svg viewBox="-29 66 66 90" preserveAspectRatio="xMidYMax meet">
        <PresentationFigure profile={profile} lift={1 - .026 * breath ** 2}
          light={ease(0, .45, time)} />
      </svg>
    </div>
  );
}
