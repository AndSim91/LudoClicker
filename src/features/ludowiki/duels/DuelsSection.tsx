import { memo, useEffect, useMemo, useRef, useState } from "react";
import { Pause, Play, RotateCcw, Swords } from "lucide-react";
import type { GameState } from "../../../game/types";
import type { BoutSide } from "../../arena/boutChoreography";
import { PRACTICE, type DuelFighter } from "./duelFighter";
import { planDuel } from "./duelPlan";
import { DuelStage, type Playback } from "./DuelStage";
import { FighterPicker } from "./FighterPicker";
import { FighterSettings } from "./FighterSettings";

const speeds = [.25, .5, 1, 1.5, 2];

export const DuelsSection = memo(function DuelsSection({ state }: { state?: GameState }) {
  const [lineup, setLineup] = useState(PRACTICE);
  const [picking, setPicking] = useState<BoutSide>();
  const [speed, setSpeed] = useState(1);
  const [playback, setPlayback] = useState<Playback>("ready");
  const [session, setSession] = useState<{ id: number; seed: string; preview?: BoutSide }>(
    () => ({ id: 0, seed: String(Date.now()) }),
  );
  const { seed, preview } = session;
  const plan = useMemo(() => planDuel(lineup, seed, preview), [lineup, seed, preview]);
  const player = useRef<HTMLDivElement>(null);
  const running = playback === "running";
  const paused = playback === "paused";

  useEffect(() => {
    const hide = () => {
      if (document.hidden) setPlayback(old => old === "running" ? "paused" : old);
    };
    document.addEventListener("visibilitychange", hide);
    return () => document.removeEventListener("visibilitychange", hide);
  }, []);

  function change(side: BoutSide, fighter: DuelFighter) {
    setLineup({ ...lineup, [side]: fighter });
    setPicking(undefined);
    setSession({ id: session.id + 1, seed });
    setPlayback("ready");
  }

  function start(single?: BoutSide, replay = false) {
    setSession({ id: session.id + 1, seed: replay ? seed : String(Date.now()), preview: single });
    setPlayback("running");
    player.current?.scrollIntoView?.({ block: "nearest" });
  }

  return (
    <div className="wiki-duels">
      <div className="wiki-duels-head">
        <h2><Swords size={21} aria-hidden="true" /> Arena di prova</h2>
        <span>Esito casuale · Nessun effetto sulla partita</span>
      </div>
      <div className="wiki-match">
        <div className="wiki-player" ref={player}>
          <DuelStage key={session.id} lineup={lineup} plan={plan} playback={playback} speed={speed}
            onFinish={() => setPlayback("finished")} />
          <div className="wiki-controls" role="group" aria-label="Comandi del duello">
            <button type="button" className="wiki-play"
              aria-label={running ? "Pausa duello" : paused ? "Riprendi duello" : undefined} onClick={() => {
              if (running) setPlayback("paused");
              else if (paused) setPlayback("running");
              else start();
            }}>
              {running ? <Pause size={16} aria-hidden="true" /> : <Play size={16} aria-hidden="true" />}
              {running ? "Pausa" : paused ? "Riprendi" : playback === "finished" && !preview ? "Nuovo duello" : "Avvia duello"}
            </button>
            <button type="button" className="wiki-replay" disabled={playback === "ready"}
              onClick={() => start(preview, true)} title="Ripeti la stessa sequenza">
              <RotateCcw size={15} aria-hidden="true" /> Rivedi
            </button>
            {preview && (running || paused) && <button type="button" onClick={() => start()}>Avvia duello</button>}
            <div className="wiki-speed" role="group" aria-label="Velocità del duello">
              {speeds.map(rate => (
                <button type="button" key={rate} aria-pressed={rate === speed} onClick={() => setSpeed(rate)}>
                  {String(rate).replace(".", ",")}×
                </button>
              ))}
            </div>
          </div>
        </div>
        {(["a", "b"] as const).map(side => (
          <FighterSettings key={side} side={side} fighter={lineup[side]} profile={plan.profiles[side === "a" ? 0 : 1]}
            onChange={fighter => change(side, fighter)} onPreview={() => start(side)}
            onPick={() => {
              if (running) setPlayback("paused");
              setPicking(side);
            }} />
        ))}
      </div>
      <p className="wiki-duels-note">
        Usa il tasto + per scegliere fino a tre colpi per atleta. Le tecniche di stile usano i movimenti della loro Forma, come nelle finali.
      </p>
      {picking && <FighterPicker state={state} side={picking} otherId={lineup[picking === "a" ? "b" : "a"].member.id}
        onPick={fighter => change(picking, fighter)} onClose={() => setPicking(undefined)} />}
    </div>
  );
});
