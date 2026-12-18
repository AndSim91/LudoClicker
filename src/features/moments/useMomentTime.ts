import { useEffect, useState } from "react";
import { motionReduced } from "../../shared/motion";
import { MOMENT_DURATION_MS } from "./momentContent";

// Lo stesso tempo del dialogo anche tornando da Outlook o da una scheda sospesa.
export function useMomentTime(finished: boolean, hidden: boolean, durationMs = MOMENT_DURATION_MS, frameMs = 32) {
  const last = durationMs / 1000;
  const [start] = useState(() => performance.now());
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    if (finished || hidden) return;
    let frame = 0, previous = 0;
    function tick(now: number) {
      const t = motionReduced() ? last : Math.min(last, (now - start) / 1000);
      if (now - previous >= frameMs || t === last) {
        setSeconds(t);
        previous = now;
      }
      if (t < last) frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [start, finished, hidden, last, frameMs]);
  return finished ? last : seconds;
}
