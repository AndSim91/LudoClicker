import { useEffect, useRef, useState } from "react";
import { motionReduced } from "../../shared/motion";

// Solo i nuovi convocati entrano in scena. Un cambio di aspetto o di posto
// conserva il passo già raggiunto. A riposo non c'è alcun timer attivo.
export function useConvocation(ids: string[], settled = 1.7) {
  const key = JSON.stringify(ids);
  const progress = useRef(new Map<string, number>());
  const [times, setTimes] = useState(() => new Map<string, number>());
  useEffect(() => {
    const team: string[] = JSON.parse(key);
    let delay = 0;
    const steps = new Map<string, number>();
    for (const id of team) {
      const current = progress.current.get(id);
      steps.set(id, current ?? -delay);
      if (current === undefined) delay += .39;
    }
    progress.current = steps;
    let frame = 0;
    let last = 0;
    function tick(now: number) {
      if (!last || now - last >= 31) {
        const dt = motionReduced() ? Infinity : last ? (now - last) / 1000 : 0;
        last = now;
        for (const [id, value] of steps) steps.set(id, Math.min(settled, value + dt));
        setTimes(new Map(steps));
      }
      if ([...steps.values()].some(t => t < settled)) frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [key, settled]);
  return ids.map(id => times.get(id) ?? 0);
}
