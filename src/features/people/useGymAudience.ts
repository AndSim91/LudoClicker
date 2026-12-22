import { useEffect, useEffectEvent, useState, type RefObject } from "react";
import type { GymSeat } from "./gymRoster";
import { canSpar } from "./gymSparring";

function opening(seats: GymSeat[]) {
  return { fans: seats.map(seat => seat(0)), turn: 0 };
}

// Una sola scadenza per tutto il pubblico. Cambiare gli iscritti o le loro
// abilitazioni aggiorna le file di ingresso, senza risorteggiare i presenti.
export function useGymAudience(
  seats: GymSeat[], hall: boolean, active: boolean, root: RefObject<HTMLDivElement | null>,
) {
  const [{ fans, turn }, setAudience] = useState(() => opening(seats));
  const size = seats.length;
  if (fans.length !== size) setAudience(opening(seats));

  // A bordo campo alterniamo i lati. Sugli spalti ogni posto appartiene
  // alla fila di profili che la tribuna ripete nei diversi settori.
  const slot = size ? turn % size : 0;
  const index = hall ? slot : Math.floor(slot / 2) + (slot % 2) * size / 2;
  const advance = useEffectEvent(() => {
    const round = 1 + Math.floor(turn / size);
    const seat = seats[index];
    const occupied = new Set(fans.map(fan => fan.id));
    let next = fans;
    // Le file più recenti escludono già i duellanti. Possono però
    // contenere qualcuno ancora seduto in un altro posto.
    for (const step of [round, 0, round + 1]) {
      const candidate = seat(step);
      if (occupied.has(candidate.id)) continue;
      next = fans.slice();
      next[index] = candidate;
      break;
    }
    setAudience({ fans: next, turn: turn + 1 });
  });

  useEffect(() => {
    if (!active || !size) return;
    let timer: number;
    let watcher: Element | undefined;
    function finish(event: Event) {
      if (event.target !== watcher) return;
      watcher?.removeEventListener("animationiteration", finish);
      if (canSpar()) advance();
      else schedule();
    }
    function schedule() {
      // Il movimento laterale dura 5,3 s. Lasciamo il tempo di finirlo.
      timer = window.setTimeout(() => {
        if (!canSpar()) return schedule();
        if (hall) return advance();
        watcher = root.current?.querySelectorAll(".gym-onlooker")[index];
        if (watcher) watcher.addEventListener("animationiteration", finish);
        else schedule();
      }, 30_000 + Math.random() * (hall ? 30_000 : 24_000));
    }
    schedule();
    return () => {
      window.clearTimeout(timer);
      watcher?.removeEventListener("animationiteration", finish);
    };
  }, [active, hall, index, root, size, turn]);

  return fans;
}
