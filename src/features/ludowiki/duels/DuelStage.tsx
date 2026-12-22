import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { BoutPair } from "../../arena/BoutPair";
import type { Lineup } from "./duelFighter";
import { POINTS_TO_WIN, STAGE, type DuelPlan } from "./duelPlan";

export type Playback = "ready" | "running" | "paused" | "finished";

interface StageProps {
  plan: DuelPlan;
  lineup: Lineup;
  playback: Playback;
  speed: number;
  onFinish: () => void;
}

/** L'orologio è locale all'arena. Le schede non si ridisegnano durante i passi. */
export function DuelStage({ plan, lineup, playback, speed, onFinish }: StageProps) {
  const { beats, profiles, duration, preview, winner } = plan;
  const [frame, setFrame] = useState({ beat: beats[0], progress: 1 });
  const { view, score, caption } = frame.beat;
  const clock = useRef({ elapsed: 0, index: 0 });
  const svg = useRef<SVGSVGElement>(null);
  const finish = useEffectEvent(onFinish);

  useEffect(() => {
    if (playback !== "running") return;
    const time = clock.current;
    let last = performance.now();
    let request = requestAnimationFrame(tick);
    function tick(now: number) {
      const previousTime = time.elapsed;
      time.elapsed += Math.max(0, now - last) * speed;
      last = now;
      const before = time.index;
      while (beats[time.index + 1]?.t <= time.elapsed) time.index++;
      const beat = beats[time.index];
      const ms = beat.view.moveMs;
      if (before !== time.index || previousTime < beat.moveAt + ms) {
        const progress = ms ? Math.min(1, (time.elapsed - beat.moveAt) / ms) : 1;
        setFrame({ beat, progress });
      }
      if (time.elapsed >= duration) finish();
      else request = requestAnimationFrame(tick);
    }
    return () => cancelAnimationFrame(request);
  }, [beats, duration, playback, speed]);

  // Anche scintille, cambio di mano e volo della spada seguono pausa e velocità.
  // Interroghiamo solo questa coppia e solo al cambio di evento o di comando.
  useLayoutEffect(() => {
    for (const animation of svg.current?.getAnimations?.({ subtree: true }) ?? []) {
      if (animation.playState === "finished") continue;
      if (animation.playbackRate !== speed) animation.playbackRate = speed;
      if (playback === "paused") animation.pause();
      else if (animation.playState === "paused") animation.play();
    }
  }, [view, playback, speed]);

  const finished = playback === "finished";
  const result = preview ? "Prova conclusa" : `Vince ${lineup[winner].name}`;
  return (
    <div className="wiki-ring">
      <div className="wiki-board" role="status">
        <span data-side="a">{lineup.a.name}</span>
        <strong><b>{score.a}</b>–<b>{score.b}</b></strong>
        <span data-side="b">{lineup.b.name}</span>
        {playback === "ready" && <small>Primo a {POINTS_TO_WIN} punti</small>}
      </div>
      <svg ref={svg} className="fd-arena" viewBox="188 9 264 169" aria-hidden="true">
        <g className={finished ? "gym-pair" : "gym-pair is-sparring"}
          style={{ "--gym-move": `${view.moveMs}ms` } as CSSProperties}>
          <BoutPair view={view} stage={STAGE} profiles={profiles} progress={frame.progress}
            sabers={{ a: profiles[0].saber, b: profiles[1].saber }} techniqueNames={false} />
        </g>
      </svg>
      <div className="wiki-commentary" role="status">
        {finished ? result : caption}
      </div>
    </div>
  );
}
