import { useEffect, useEffectEvent, useState } from "react";
import { ambientMotionStopped } from "../../shared/motion";
import type { GymSeat } from "./gymRoster";

const AUDIENCE_INTERVAL_MS = 30_000;

function opening(seats: GymSeat[]) {
  return { fans: seats.map(seat => seat(0)), turn: 0 };
}

// Una sola scadenza per tutto il pubblico. Cambiare gli iscritti o le loro
// abilitazioni aggiorna le file di ingresso, senza risorteggiare i presenti.
export function useGymAudience(seats: GymSeat[], hall: boolean, active: boolean) {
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
    // Il tempo reale non dipende né dalla velocità di gioco né dalle animazioni del fondale.
    const timer = window.setInterval(() => {
      if (!document.hidden && !ambientMotionStopped()) advance();
    }, AUDIENCE_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [active, size]);

  return fans;
}
