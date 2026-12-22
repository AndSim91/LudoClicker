import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";
import { fillLesson, sampleLesson, type LessonSchool } from "./mixedLesson";

function start(school: LessonSchool | undefined, count: number) {
  const pupils = school && count ? fillLesson(sampleLesson(school, count), count, []) : [];
  return { pupils, count };
}

// Una sola scadenza per classe. La coda dei corsi può cambiare anche più
// volte durante un esercizio senza azzerare l'attesa o spostare gli allievi.
export function useMixedLesson(
  school: LessonSchool | undefined, requested: number, capacity: number,
  active: boolean, scene: RefObject<HTMLDivElement | null>,
) {
  const [group, setGroup] = useState(() => start(school, requested));
  const turn = useRef(0);
  // Se un corso termina, gli altri non cambiano fila. Una pausa vera chiude
  // la classe. Conserviamo anche i posti nascosti da un pannello più stretto.
  const count = requested ? Math.min(capacity, Math.max(group.count, requested)) : 0;
  if (!requested && group.count) setGroup(start(undefined, 0));
  if (school && requested > group.count) {
    const extra = requested - group.count;
    const pool = sampleLesson(school, extra, group.pupils);
    setGroup({ count: requested, pupils: [...group.pupils, ...fillLesson(pool, extra, group.pupils)] });
  }

  const latest = useRef({ school, group });
  useLayoutEffect(() => { latest.current = { school, group }; }, [school, group]);

  const enabled = !!school && active && count > 0;
  useEffect(() => {
    const root = scene.current;
    if (!enabled || !root) return;
    let timer: number;
    let joint: Element | null = null;
    const finish = (event: Event) => {
      if (event.target !== joint) return;
      joint?.removeEventListener("animationiteration", finish);
      const index = turn.current++ % count;
      const { school, group } = latest.current;
      if (school) {
        const others = group.pupils.slice(0, count).filter((_, i) => i !== index);
        const pool = sampleLesson(school, 1, group.pupils, turn.current);
        const [next] = fillLesson(pool, 1, others);
        if (next) {
          const pupils = group.pupils.slice();
          pupils[index] = next;
          setGroup({ ...group, pupils });
        }
      }
      schedule();
    };
    const schedule = () => {
      // Il ciclo più lungo dura 5,6 s. Restiamo entro un minuto anche
      // aspettando il recupero della tecnica già iniziata.
      timer = window.setTimeout(() => {
        const seat = root.querySelector(`[data-lesson-seat="${turn.current % count}"]`);
        joint = seat?.querySelector('.iscene-arm, .hl-joint, .dual-arm[data-hand="near"]') ?? null;
        if (joint) joint.addEventListener("animationiteration", finish);
        else schedule();
      }, 30_000 + Math.random() * 24_000);
    };
    schedule();
    return () => {
      window.clearTimeout(timer);
      joint?.removeEventListener("animationiteration", finish);
    };
  }, [enabled, count, scene]);
  return { count, pupils: group.pupils };
}
