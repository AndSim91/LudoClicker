import { useLayoutEffect, useRef, type PointerEvent } from "react";
import { ambientMotionStopped } from "../../shared/motion";

type Point = { x: number; y: number };
type Draft = { id: string; progress: number; length: number; inputs: number };
const TAP_SLOP = 12;

/** Un contatto che ha iniziato a scorrere resta escluso anche se torna al punto di partenza. */
export function usePhoneWriting(draft: Draft | null, onWrite: () => void) {
  const starts = useRef(new Map<number, Point>());
  const pending = useRef<(Point & Draft) | null>(null);
  const effects = useRef<HTMLDivElement>(null);
  const slot = useRef(0);

  useLayoutEffect(() => {
    if (!draft) {
      starts.current.clear();
      pending.current = null;
      return;
    }
    const tap = pending.current;
    const layer = effects.current;
    if (!tap || !layer || draft.inputs === tap.inputs) return;
    pending.current = null;
    // L'invio automatico può avere già aperto la bozza successiva.
    const end = draft.id === tap.id ? draft.progress : tap.length;
    const amount = Math.floor(end) - Math.floor(tap.progress);
    if (amount <= 0) return;

    // Riusa pochi elementi senza aggiungere un render per ogni dito.
    const pop = layer.children[slot.current++ % layer.childElementCount] as HTMLElement;
    if (!pop.animate) return;
    const rect = layer.getBoundingClientRect();
    pop.style.left = `${Math.max(24, Math.min(rect.width - 24, tap.x - rect.left))}px`;
    pop.style.top = `${Math.max(36, tap.y - rect.top - 20)}px`;
    pop.dataset.gain = `+${amount}`;
    pop.getAnimations().forEach(animation => animation.cancel());
    pop.animate([
      { transform: "translate(-50%, -50%)", opacity: 1 },
      { transform: "translate(-50%, -145%)", opacity: 0 },
    ], { duration: 480, easing: "ease-out" });
  }, [draft]);

  function moved(event: PointerEvent<HTMLDivElement>) {
    const point = starts.current.get(event.pointerId);
    return !point || Math.hypot(event.clientX - point.x, event.clientY - point.y) > TAP_SLOP;
  }

  function cancel(event: PointerEvent<HTMLDivElement>) {
    starts.current.delete(event.pointerId);
  }

  const handlers = draft && {
    onPointerDown(event: PointerEvent<HTMLDivElement>) {
      if (event.button !== 0) return;
      // Mantieni il destinatario anche se il testo sotto al dito viene ricreato.
      if (event.isTrusted) event.currentTarget.setPointerCapture(event.pointerId);
      starts.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    },
    onPointerMove(event: PointerEvent<HTMLDivElement>) {
      if (moved(event)) cancel(event);
    },
    onPointerCancel: cancel,
    onLostPointerCapture: cancel,
    onPointerUp(event: PointerEvent<HTMLDivElement>) {
      const valid = !moved(event);
      cancel(event);
      if (!valid) return;
      if (!ambientMotionStopped()) pending.current = { ...draft, x: event.clientX, y: event.clientY };
      onWrite();
    },
  };
  return { handlers, effects };
}
