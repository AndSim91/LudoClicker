import { Check, Send } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { ambientMotionStopped } from "../../shared/motion";

type Props = {
  ready: boolean;
  sending: boolean;
  count: number;
  length: number;
  inputs: number;
  onWrite: () => void;
  onSend: () => void;
};

function SendButton({ onSend }: Pick<Props, "onSend">) {
  // La piuma cambia funzione sotto il pollice. Ignora la coda della raffica.
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    const timer = window.setTimeout(() => setArmed(true), 360);
    return () => window.clearTimeout(timer);
  }, []);
  return (
    <button className="draft-key" type="button" disabled={!armed}
      data-tutorial-region="composer-body" onClick={onSend}>
      <span className="draft-face"><Send aria-hidden /></span>
      Invia
    </button>
  );
}

export function PhoneWritingControl({ ready, sending, count, length, inputs, onWrite, onSend }: Props) {
  const face = useRef<HTMLSpanElement>(null);
  const previous = useRef(inputs);
  useEffect(() => {
    const tapped = previous.current !== inputs;
    previous.current = inputs;
    if (!tapped || !face.current?.animate || ambientMotionStopped()) return;
    const press = face.current.animate([
      { transform: "translateY(3px) scale(.91)" },
      { transform: "scale(1.025)", offset: .72 },
      { transform: "none" },
    ], { duration: 175, easing: "ease-out" });
    return () => press.cancel();
  }, [inputs]);

  return (
    <div className="draft-action">
      <svg className="draft-ring" viewBox="0 0 100 100" aria-hidden="true">
        <circle cx="50" cy="50" r="47" />
        <circle cx="50" cy="50" r="47" pathLength="100"
          strokeDasharray={`${100 * count / Math.max(1, length)} 100`} />
      </svg>
      {ready ? <SendButton onSend={onSend} /> : (
        <button className="draft-key" type="button" data-write="" aria-label="Tocca per scrivere"
          onClick={event => { if (event.detail === 0) onWrite(); }}>
          <span ref={face} className="draft-face">
            {sending ? <Check aria-hidden /> : (
              <svg viewBox="0 0 60 60" aria-hidden="true" fill="currentColor">
                <path d="M5 56Q9 47 15 40Q12 30 18 22L20 30Q22 15 34 10L33 16Q40 4 54 3Q59 7 54 17Q51 22 41 24L49 25Q42 36 30 36L35 38Q25 45 15 44L8 57Q5 59 5 56Z" />
                <path d="M14 44Q28 24 48 11Q29 28 16 46Z" fill="#87ead8" />
              </svg>
            )}
          </span>
          {sending ? "In uscita…" : "Tocca per scrivere"}
        </button>
      )}
      <span className="composer-status-count">{count} / {length} caratteri</span>
    </div>
  );
}
