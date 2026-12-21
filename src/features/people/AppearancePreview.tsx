import { useEffect, useEffectEvent, useRef, useState } from "react";
import type { BladeReaction } from "../../game/athleteAppearance";
import { FORM_MOTION } from "./athleteMotion";
import type { MemberProfile } from "./memberProfile";
import { PresentationFigure } from "./PresentationFigure";
import { ease, playScene, pulse } from "./sceneMotion";
import { useOnScreen } from "./useOnScreen";

interface Reaction {
  kind: BladeReaction;
  onIgnite: () => void;
  onFinish: () => void;
}

const sequences = {
  recoil: { movement: "recoilFromBlade", duration: 3.75, off: [1.93, 2.095], on: [2.78, 2.995] },
  stare: { movement: "lookAtPlayer", duration: 3.5, off: [2.215, 2.34], on: [2.55, 2.72] },
} as const;

function BladeReactionFigure({ profile, reaction }: { profile: MemberProfile; reaction: Reaction }) {
  const [time, setTime] = useState(0);
  const { movement, duration, on, off } = sequences[reaction.kind];
  const ignite = useEffectEvent(reaction.onIgnite);
  const finish = useEffectEvent(reaction.onFinish);
  useEffect(() => {
    let start: number | undefined;
    let blue = false;
    function tick(now: number) {
      start ??= now;
      const seconds = (now - start) / 1000;
      if (!blue && seconds >= on[0]) {
        blue = true;
        ignite();
      }
      if (seconds >= duration) return finish();
      setTime(seconds);
      frame = requestAnimationFrame(tick);
    }
    let frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [duration, on]);

  // Allarga il campo quando il braccio si distende, tenendo i piedi sulla pedana.
  const pullBack = pulse(0, .5, duration - .35, duration, time);
  return (
    <g transform={`translate(0 150) scale(${1 - .16 * pullBack}) translate(0 -150)`}>
      <PresentationFigure profile={profile} gesture={{ movement, progress: time / duration }}
        light={1 - ease(off[0], off[1], time) + ease(on[0], on[1], time)} />
    </g>
  );
}

export function AppearancePreview({ profile, reaction }: { profile: MemberProfile; reaction?: Reaction }) {
  const [ref, visible] = useOnScreen();
  const [time, setTime] = useState(0);
  const progress = useRef({ time: 0 });
  const idle = visible && !reaction;
  const reacting = !!reaction;
  useEffect(() => {
    if (reacting) {
      progress.current.time = 1;
      return;
    }
    return playScene(idle, progress.current, setTime, 1);
  }, [idle, reacting]);
  const breath = Math.sin(time * Math.PI * 1000 / FORM_MOTION[profile.form].guard.ms);
  return (
    <div className="look-preview" ref={ref} aria-hidden="true">
      <div className="look-beam" />
      <div className="look-stage" />
      <svg viewBox="-29 66 66 90" preserveAspectRatio="xMidYMax meet">
        {reaction ? <BladeReactionFigure profile={profile} reaction={reaction} /> : (
          <PresentationFigure profile={profile} lift={1 - .026 * breath ** 2}
            light={ease(0, .45, time)} />
        )}
      </svg>
    </div>
  );
}
