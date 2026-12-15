import { useEffectEvent, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { SECRET_LEGENDARIES } from "../../content/secretLegendaries";
import type { ChroniclesDuelResult, RockPaperScissorsChoice } from "../../game/types";
import { CHOICE_LABELS } from "./chroniclesPresentation";
import { ChroniclesClashArt } from "./ChroniclesClashArt";
import "../../styles/chronicles-clash.css";
import "../../styles/chronicles-impact.css";

const durationMs = 2450;

function Side({ name, choice }: { name: string; choice: RockPaperScissorsChoice }) {
  return (
    <div className="clash-side" data-move={choice}>
      <span>{name}</span>
      <b>{CHOICE_LABELS[choice]}</b>
    </div>
  );
}

export function ChroniclesClash({ duel, onFinish }: {
  duel: ChroniclesDuelResult;
  onFinish: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const finish = useEffectEvent(onFinish);
  const { playerWins, legendaryWins, legendaryId, lastHand, discipline } = duel;
  const { playerChoice, legendaryChoice, outcome } = lastHand;
  const opponent = SECRET_LEGENDARIES[legendaryId].firstName;
  const final = playerWins === 2 || legendaryWins === 2;
  const result = outcome === "draw" ? "Pareggio" :
    `${final ? "Sfida" : "Mano"} ${outcome === "player" ? "vinta" : "persa"}`;

  useLayoutEffect(() => {
    const element = dialog.current!;
    element.showModal();
    const timer = window.setTimeout(() => finish(), durationMs);
    return () => {
      window.clearTimeout(timer);
      element.close();
    };
  }, []);

  return createPortal(
    <dialog
      className="chronicles-clash"
      ref={dialog}
      aria-label={`Tu con ${CHOICE_LABELS[playerChoice]}, ${opponent} con ${CHOICE_LABELS[legendaryChoice]}. ${result}.`}
      style={{ "--duration": `${durationMs}ms` } as CSSProperties}
      onCancel={(event) => { event.preventDefault(); onFinish(); }}
    >
      <div className="clash-bar">
        <span>Chronicles · {discipline === "arena" ? "Arena" : "Stile"}</span>
        <button type="button" onClick={onFinish}>Salta</button>
      </div>
      <ChroniclesClashArt hand={lastHand} />
      <div className="clash-board">
        <Side name="Tu" choice={playerChoice} />
        <div className="clash-verdict" data-outcome={outcome}>
          <div className="clash-versus" aria-hidden="true">✦</div>
          <div className="clash-points">
            <strong>{result}</strong>
            <b>{playerWins} – {legendaryWins}</b>
          </div>
        </div>
        <Side name={opponent} choice={legendaryChoice} />
      </div>
    </dialog>,
    document.body,
  );
}

export function ChroniclesHandReplay({ duel }: { duel: ChroniclesDuelResult }) {
  const [playing, setPlaying] = useState(false);
  return (
    <>
      <button type="button" className="chronicles-hand-replay" onClick={() => setPlaying(true)}
        aria-label={`Rivedi la mano di ${duel.discipline === "arena" ? "Arena" : "Stile"}`}>
        <span aria-hidden="true">↻</span> Rivedi la mano
      </button>
      {playing && <ChroniclesClash duel={duel} onFinish={() => setPlaying(false)} />}
    </>
  );
}
