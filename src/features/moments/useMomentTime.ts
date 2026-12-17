import { useEffect, useState } from "react";
import { motionReduced } from "../../shared/motion";
import { MOMENT_DURATION_MS } from "./momentContent";

const LAST = MOMENT_DURATION_MS / 1000;

// Lo stesso tempo del dialogo anche tornando da Outlook o da una scheda sospesa.
export function useMomentTime(finished: boolean, hidden: boolean) {
  const [start] = useState(() => performance.now());
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    if (finished || hidden) return;
    let frame = 0, previous = 0;
    function tick(now: number) {
      const t = motionReduced() ? LAST : Math.min(LAST, (now - start) / 1000);
      if (now - previous >= 32 || t === LAST) {
        setSeconds(t);
        previous = now;
      }
      if (t < LAST) frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [start, finished, hidden]);
  return finished ? LAST : seconds;
}
