import { usePhoneBack } from "../../shared/usePhoneBack";
import { usePhone } from "../../shared/usePhone";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { hitSeal, RECOVERY_MS, SEAL_SIZE, TEAM_SIZE } from "../../game/cthulhuRitual";
import type { CthulhuRitual as Ritual, GameAction, GameState } from "../../game/types";
import { motionReduced } from "../../shared/motion";
import { CthulhuAction } from "./CthulhuAction";
import { CthulhuBattle } from "./CthulhuBattle";
import { CthulhuTeam } from "./CthulhuTeam";
import { CthulhuSeal } from "./CthulhuSeal";
import { cthulhuLineup } from "./cthulhuLineup";
import { ritualCues, TIMING_TEXT } from "./cthulhuCues";
import { ritualMove } from "./cthulhuChoreography";
import { useSealBeat } from "./useSealBeat";
import "../../styles/cthulhu-ritual.css";

interface Props {
  ritual: Ritual;
  state: GameState;
  dispatch: (action: GameAction) => void;
  resolve: () => void;
  enabled: boolean;
}

export function CthulhuRitual({ ritual, state, dispatch, resolve, enabled }: Props) {
  const { timings, teamIds } = ritual;
  const { contacts, collaborators, appearancePurchases } = state;
  const attempt = state.finale?.cthulhu?.attempts ?? 0;
  const team = useMemo(() => cthulhuLineup({ contacts, collaborators, appearancePurchases }, teamIds),
    [contacts, collaborators, appearancePurchases, teamIds]);
  const cues = useMemo(() => ritualCues(team), [team]);
  const [phase, setPhase] = useState<"ready" | "active" | "feedback" | "paused">("ready");
  const modal = useRef<HTMLDialogElement>(null);
  const control = useRef<HTMLButtonElement>(null);
  const done = timings.length === SEAL_SIZE;
  const playing = phase === "active" || phase === "feedback";
  const index = Math.min(SEAL_SIZE - 1, timings.length - Number(phase === "feedback"));
  const cue = cues[index];
  const feedback = phase === "feedback" ? timings[index] : undefined;
  const phone = usePhone();
  usePhoneBack(playing && !done, () => setPhase("paused"));
  const still = !enabled || motionReduced();
  const turn = index + attempt;
  const move = ritualMove(turn, cue.active === undefined ? 0 : undefined);

  const play = useCallback((deltaMs: number | null) => {
    dispatch({ type: "PLAY_CTHULHU_BEAT", index, deltaMs });
    setPhase("feedback");
  }, [dispatch, index]);
  const { strike, ring } = useSealBeat(index, phase === "active", play);

  useLayoutEffect(() => {
    const dialog = modal.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  useLayoutEffect(() => {
    control.current?.focus({ preventScroll: true });
  }, [playing]);

  useEffect(() => {
    if (!done && phase !== "feedback") return;
    const timer = window.setTimeout(() => {
      if (done) resolve();
      else setPhase("active");
    }, done ? 820 : RECOVERY_MS);
    return () => window.clearTimeout(timer);
  }, [done, phase, resolve]);

  useEffect(() => {
    const suspend = () => {
      if (document.hidden && playing && !done) setPhase("paused");
    };
    const rotate = () => { if (playing && !done) setPhase("paused"); };
    document.addEventListener("visibilitychange", suspend);
    if (phone) window.addEventListener("orientationchange", rotate);
    return () => {
      document.removeEventListener("visibilitychange", suspend);
      window.removeEventListener("orientationchange", rotate);
    };
  }, [done, playing, phone]);

  const pause = () => { if (!done) setPhase(playing ? "paused" : "active"); };
  const returning = phase === "paused" || timings.length > 0;
  const accent = cue.active === undefined ? "#ffdf9a" : team[cue.active].profile.saber;
  const seal = (
    <CthulhuSeal team={team} active={playing ? cue.active : undefined} timings={timings} feedback={feedback}
      index={index} playing={playing} ring={ring} branch={cue.branch} />
  );
  return (
    <dialog ref={modal} className={`moment-layer is-cthulhu seal-game${still ? " is-still" : ""}`}
      aria-label="Il sigillo dei sei" aria-describedby="seal-help"
      data-wave={Math.floor(index / TEAM_SIZE)}
      data-result={feedback ? hitSeal(feedback) ? "hit" : "miss" : undefined}
      style={{ "--spark": playing ? accent : undefined, "--contact": `${move.duration}ms` } as CSSProperties}
      onCancel={(event) => { event.preventDefault(); if (playing) pause(); }}>
      <CthulhuBattle>
        {cue.active !== undefined && seal}
        {playing && !still
          ? <CthulhuAction team={team} index={index} key={index} active={cue.active} turn={turn} feedback={feedback} />
          : <CthulhuTeam team={team} />}
        {cue.active === undefined && seal}
      </CthulhuBattle>
      <div className="seal-panel">
        <small>{playing ? cue.phase : "R’lyeh · Il Grande Antico"}</small>
        <h2>{playing ? cue.name : returning ? "Rituale in pausa" : "Il sigillo dei sei"}</h2>
        {playing ? (
          <>
            <ol className="seal-progress" aria-label="Prove del rituale">
              {cues.map((step, i) => <li key={i} aria-current={index === i ? "step" : undefined}
                aria-label={step.name + (timings[i] ? " · " + TIMING_TEXT[timings[i]] : "")}
                className={timings[i] ? hitSeal(timings[i]) ? "lit" : "broken" : ""} />)}
            </ol>
            <div className="seal-call" role="status" id="seal-help">
              {feedback ? TIMING_TEXT[feedback] : <><span>Attendi</span><strong>Ora!</strong></>}
            </div>
            <button type="button" className="seal-touch" ref={control} aria-label="Agisci"
              onPointerDown={(event) => {
                if (event.button === 0 && event.isPrimary) strike();
              }}
              onClick={(event) => { if (event.detail === 0) strike(); }} />
          </>
        ) : (
          <>
            <p id="seal-help">{phone ? "Tocca" : "Tocca o premi Spazio"} {still ? "quando compare «Ora!»." :
              "quando il cerchio raggiunge l’anello dorato."}
              <br />Ogni tocco a tempo rafforza i sei. Ogni errore li indebolisce.</p>
            <button ref={control} type="button" className="seal-start" onClick={pause}>
              {returning ? "Riprendi" : "Guida i sei"}
            </button>
          </>
        )}
      </div>
      {playing && !done && (
        <div className="moment-actions">
          <button type="button" className="moment-skip" onClick={pause}>Pausa</button>
        </div>
      )}
    </dialog>
  );
}
