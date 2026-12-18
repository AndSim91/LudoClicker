import { useEffect, useRef, useState } from "react";
import type { GameState } from "../../game/types";
import { motionReduced } from "../../shared/motion";
import { SaluteCourt } from "./SaluteCourt";
import { SALUTE_MS, saluteFormation } from "./saluteFormation";
import { SaluteGym } from "./SaluteGym";
import "../../styles/salute.css";

export function OrderSalute({ state, onNext }: { state: GameState; onNext: () => void }) {
  const [team] = useState(() => saluteFormation(state));
  const [still] = useState(() => motionReduced() || document.documentElement.dataset.theme === "light");
  const [ready, setReady] = useState(still);
  const dialog = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (ready) {
      button.current?.focus();
      return;
    }
    dialog.current?.focus();
    const timer = window.setTimeout(() => setReady(true), SALUTE_MS);
    return () => window.clearTimeout(timer);
  }, [ready]);

  return (
    <div ref={dialog} tabIndex={-1} className={`moment-layer is-salute${still ? " is-static" : ""}`} role="dialog" aria-modal="true"
      aria-labelledby="salute-title" aria-describedby="salute-body">
      <div className="salute-stage" aria-hidden="true">
        <SaluteGym />
        <SaluteCourt team={team} finished={ready} />
      </div>
      <div className="moment-card">
        <h2 id="salute-title">Il saluto dell’Ordine</h2>
        <p id="salute-body">I sei atleti si inchinano e incrociano le spade sopra le loro teste. Un lampo illumina la palestra.</p>
        {ready && <button className="moment-skip" ref={button} onClick={onNext}>Avanti</button>}
      </div>
    </div>
  );
}
