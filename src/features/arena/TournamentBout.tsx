import { useEffect, useState, type ComponentProps } from "react";
import { BoutPair } from "./BoutPair";

/** Solo la coppia ridisegna i fotogrammi fra due eventi. Tabellone, giudici e
 * Servizio continuano a seguire la cronologia della gara. */
export function TournamentBout(props: Omit<ComponentProps<typeof BoutPair>, "progress">) {
  const { moveMs, origin } = props.view;
  const [frame, setFrame] = useState({ origin, progress: origin ? 0 : 1 });
  useEffect(() => {
    if (!origin || !moveMs) return;
    const start = origin.startedAt ?? performance.now();
    let request = requestAnimationFrame(tick);
    function tick(now: number) {
      const progress = Math.max(0, Math.min(1, (now - start) / moveMs));
      setFrame({ origin, progress });
      if (progress < 1) request = requestAnimationFrame(tick);
    }
    return () => cancelAnimationFrame(request);
  }, [origin, moveMs]);
  return <BoutPair {...props} progress={frame.origin === origin ? frame.progress : 0} />;
}
