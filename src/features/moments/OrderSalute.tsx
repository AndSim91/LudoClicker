import { useEffect, useId, useRef, useState } from "react";
import { CONSTELLATION_SIZE } from "../../content/constellation";
import { motionReduced } from "../../shared/motion";
import { FinaleHarbor } from "./FinaleHarbor";
import { SaluteTeam } from "./SaluteTeam";
import "../../styles/salute.css";

const SALUTE_MS = 4_000;

function Court() {
  const id = useId();
  return (
    <svg className="salute-court" viewBox="-152 -105 304 176" aria-hidden="true">
      <defs>
        <radialGradient id={id}>
          <stop stopColor="#0d3659" />
          <stop offset=".46" stopColor="#24587a" />
          <stop offset=".84" stopColor="#092e52" />
          <stop offset="1" stopColor="#041932" />
        </radialGradient>
      </defs>
      <g transform="scale(1 .525)">
        <circle cy="6" r="127" fill="#030f22" stroke="#1b5074" />
        <circle r="127" fill={`url(#${id})`} stroke="#e2bb72" strokeWidth="1.2" />
        {Array.from({ length: 24 }, (_, i) => (
          <path key={i} transform={`rotate(${i * 15})`} d="M0-126V-40" stroke="#072542" strokeWidth=".55" />
        ))}
        <g fill="none">
          <circle r="121" stroke="#41637c" strokeWidth="3" strokeDasharray=".6 2.56" />
          <circle r="116" stroke="#e3c989" strokeWidth=".55" />
          <circle r="90" stroke="#0a233d" strokeWidth=".65" />
          <circle r="76" stroke="#7ab5cf" strokeWidth=".5" />
          <circle r="72" stroke="#a9d8e6" strokeWidth=".35" />
          <circle r="40" stroke="#ffce72" strokeWidth=".7" />
        </g>
        <g className="salute-inlay">
          <circle r="36" fill="#072240" stroke="#ffe0a2" strokeWidth=".65" />
          <image href="/assets/ordine-emblem.webp" x="-23" y="-30" width="46" height="60" />
        </g>
        {Array.from({ length: CONSTELLATION_SIZE }, (_, i) => (
          <path key={i} className="salute-mark" transform={`rotate(${360 * i / CONSTELLATION_SIZE})`}
            d="M0-111L1-107L3.5-106L1-105L0-101L-1-105L-3.5-106L-1-107Z" fill="#ffdb8d" />
        ))}
      </g>
      <SaluteTeam />
    </svg>
  );
}

export function OrderSalute({ onNext }: { onNext: () => void }) {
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
        <FinaleHarbor />
        <Court />
      </div>
      <div className="moment-card">
        <h2 id="salute-title">Il saluto dell’Ordine</h2>
        <p id="salute-body">I sei atleti si riuniscono in cerchio e incrociano le spade sopra lo stemma dell’Ordine delle Onde.</p>
        {ready && <button className="moment-skip" ref={button} onClick={onNext}>Avanti</button>}
      </div>
    </div>
  );
}
