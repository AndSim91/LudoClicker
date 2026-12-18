import { useEffectEvent, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { SECRET_LEGENDARIES } from "../../content/secretLegendaries";
import type { ChroniclesDuelResult } from "../../game/types";
import { CHOICE_LABELS } from "./chroniclesPresentation";
import { ChroniclesClashArt } from "./ChroniclesClashArt";
import { ChroniclesClashBoard } from "./ChroniclesClashBoard";
import { ChroniclesSky } from "./ChroniclesSky";
import "../../styles/chronicles-clash.css";
import "../../styles/chronicles-impact.css";

const durationMs = 2450;

export function ChroniclesClash({ duel, onFinish }: {
  duel: ChroniclesDuelResult;
  onFinish: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const finish = useEffectEvent(onFinish);
  const { playerWins, legendaryWins, legendaryId, lastHand } = duel;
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
      aria-description={`${duel.discipline === "arena" ? "Arena" : "Stile"}. Punteggio: tu ${playerWins}, ${opponent} ${legendaryWins}.`}
      style={{ "--duration": `${durationMs}ms` } as CSSProperties}
      onCancel={(event) => { event.preventDefault(); onFinish(); }}
    >
      <ChroniclesSky outcome={outcome} />
      <ChroniclesClashArt hand={lastHand} />
      <ChroniclesClashBoard duel={duel} opponent={opponent} result={result} />
      <button className="clash-skip" type="button" onClick={onFinish}>Salta</button>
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
