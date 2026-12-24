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
    if (draft.progress >= draft.length) starts.current.clear();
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
    const key = layer.parentElement?.querySelector(".draft-ring")?.getBoundingClientRect();
    const nearKey = key && tap.y >= key.top && tap.x >= key.left && tap.x <= key.right;
    const x = nearKey ? key.right + 14 : tap.x;
    const y = nearKey ? key.top + 16 : tap.y - 20;
    pop.style.left = `${Math.max(24, Math.min(rect.width - 24, x - rect.left))}px`;
    pop.style.top = `${Math.max(36, y - rect.top)}px`;
    pop.dataset.gain = `+${amount}`;
    pop.getAnimations().forEach(animation => animation.cancel());
    pop.animate([
      { transform: "translate(-50%, -50%)", opacity: 1 },
      { transform: "translate(-50%, -145%)", opacity: 0 },
    ], { duration: 480, easing: "ease-out" });
  }, [draft]);

  function moved(event: PointerEvent<HTMLElement>) {
    const point = starts.current.get(event.pointerId);
    return !point || Math.hypot(event.clientX - point.x, event.clientY - point.y) > TAP_SLOP;
  }

  function cancel(event: PointerEvent<HTMLElement>) {
    starts.current.delete(event.pointerId);
  }

  const handlers = draft && {
    onPointerDown(event: PointerEvent<HTMLElement>) {
      if (event.button !== 0) return;
      // I comandi conservano il proprio click. Il pulsante con la piuma
      // condivide invece lo stesso gesto e la stessa soglia del resto della bozza.
      if (event.target instanceof Element &&
          event.target.closest("button:not([data-write]), label, input, select, textarea, a[href]")) return;
      // Mantieni il destinatario anche se il testo sotto al dito viene ricreato.
      if (event.isTrusted) event.currentTarget.setPointerCapture(event.pointerId);
      starts.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    },
    onPointerMove(event: PointerEvent<HTMLElement>) {
      if (moved(event)) cancel(event);
    },
    onPointerCancel: cancel,
    onLostPointerCapture: cancel,
    onPointerUp(event: PointerEvent<HTMLElement>) {
      const valid = !moved(event);
      cancel(event);
      if (!valid) return;
      if (!ambientMotionStopped()) pending.current = { ...draft, x: event.clientX, y: event.clientY };
      onWrite();
    },
  };
  return { handlers, effects };
}
