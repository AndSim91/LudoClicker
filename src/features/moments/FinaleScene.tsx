import { useEffect, useId, useRef, useState, type CSSProperties } from "react";
import { Icon } from "../../components/common/Icon";
import type { GameState } from "../../game/types";
import { motionReduced } from "../../shared/motion";
import { FINALE_DURATION_MS, HARBOR_MS, SPECIAL_THANKS_DURATION_MS, SPECIAL_THANKS_START_MS } from "./endingSequence";
import { FinaleArt } from "./FinaleArt";
import { FinaleCredits } from "./FinaleCredits";
import type { MomentContent } from "./momentContent";
import { OrderSalute } from "./OrderSalute";
import { useFinaleMusic } from "./useFinaleMusic";
import "../../styles/finaleMusic.css";

const timings = {
  "--ending-time": `${FINALE_DURATION_MS}ms`,
  "--thanks-start": `${SPECIAL_THANKS_START_MS}ms`,
  "--thanks-time": `${SPECIAL_THANKS_DURATION_MS}ms`,
  "--harbor-start": `${HARBOR_MS}ms`,
} as CSSProperties;

function VolumeControl({ volume, changeVolume }: { volume: number; changeVolume: (value: number) => void }) {
  const [open, setOpen] = useState(false);
  const panel = useId();
  const toggle = useRef<HTMLButtonElement>(null);
  return (
    <div className="ending-volume"
      onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false); }}
      onKeyDown={(event) => {
        if (event.key !== "Escape" || !open) return;
        event.stopPropagation();
        setOpen(false);
        toggle.current?.focus();
      }}>
      <button ref={toggle} type="button" aria-label="Volume della musica" aria-expanded={open}
        aria-controls={panel} title={`Volume della musica · ${volume}%`} onClick={() => setOpen(!open)}>
        <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
          <path fill="currentColor" d="M3 9h4l5-4v14l-5-4H3z" />
          <path fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"
            d={volume === 0 ? "M16 9l6 6m0-6-6 6" : "M15.5 8.5a5 5 0 0 1 0 7" + (volume > 50 ? "M18 5a9.5 9.5 0 0 1 0 14" : "")} />
        </svg>
      </button>
      <div id={panel} hidden={!open}>
        <strong>A Story of LudoClicker</strong>
        <label>Volume <span>{volume}%</span>
          <input type="range" min="0" max="100" value={volume} aria-label="Volume della canzone" aria-valuetext={`${volume}%`}
            onChange={(event) => changeVolume(event.currentTarget.valueAsNumber)} />
        </label>
      </div>
    </div>
  );
}

export function FinaleScene({ state, content, onDismiss }: {
  state: GameState;
  content: Extract<MomentContent, { kind: "finale" }>;
  onDismiss: () => void;
}) {
  const { scene, phase, finished, player, play, volume, changeVolume } = useFinaleMusic();
  const [still] = useState(motionReduced);
  const button = useRef<HTMLButtonElement>(null);
  const started = phase !== "salute";
  useEffect(() => {
    if (!started) return;
    button.current?.focus();
    const handleKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      onDismiss();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [started, onDismiss]);

  return (
    <>
      <audio {...player} preload="none" />
      {!started ? <OrderSalute state={state} onNext={play} /> : (
        <div ref={scene} className={`moment-layer is-finale${still ? " is-static" : ""}${finished ? " is-finished" : ""}`}
          data-music={phase} style={timings} onClick={finished ? onDismiss : undefined}
          role="dialog" aria-modal="true" aria-labelledby="moment-title" aria-describedby="moment-body">
          <FinaleArt />
          <div className="moment-card">
            <span className="moment-progress" aria-hidden="true"><span /></span>
            <div className="moment-heading">
              <span className="moment-icon" aria-hidden="true"><Icon name="trophy" /></span>
              <div>
                <small className="moment-kicker">{content.kicker}</small>
                <h2 id="moment-title" className="moment-title">{content.title}</h2>
              </div>
            </div>
            <p id="moment-body" className="moment-body">{content.body}</p>
            <FinaleCredits state={state} />
            <div className="moment-actions" onClick={(event) => event.stopPropagation()}>
              {phase === "silent"
                ? <span role="status">Musica non disponibile</span>
                : <VolumeControl volume={volume} changeVolume={changeVolume} />}
              {phase === "paused" && <button type="button" className="moment-skip" onClick={play}>Riprendi</button>}
              <button ref={button} type="button" className="moment-skip" onClick={onDismiss}>
                {finished ? "Continua in modalità libera" : <>Salta<span className="moment-skip-onde" aria-hidden="true"> ▸</span></>}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
