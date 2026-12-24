import { useLayoutEffect, useRef } from "react";
import { EditorialScene, type OfficeFrame } from "../../features/people/editorial/EditorialScene";
import { typingGesture } from "../../features/people/editorial/officeMotion";
import { playScene } from "../../features/people/sceneMotion";
import { useOnScreen } from "../../features/people/useOnScreen";

type Props = { id?: string; progress: number; sending: boolean; paused: boolean };

// Il monitor segue la bozza. La pressione dei tasti e il volo usano il tempo
// della scena, senza trattenere la prossima email in attesa dell'animazione.
export function PhoneDraftOffice({ id, progress, sending, paused }: Props) {
  const [office, visible] = useOnScreen();
  const frame = useRef<OfficeFrame>(null);
  const clock = useRef({ time: 0, id, progress, typed: -1, sent: -5, near: false });
  useLayoutEffect(() => {
    const state = clock.current;
    if (state.id !== id && sending && state.time - state.sent > 4) state.sent = state.time;
    if (state.id === id && state.progress < progress) {
      state.typed = state.time;
      state.near = !state.near;
    }
    state.id = id;
    state.progress = progress;
  }, [id, progress, sending]);

  useLayoutEffect(() => {
    if (!visible) return;
    const state = clock.current;
    const draw = (t: number) => {
      const flight = t - state.sent;
      if (t >= 0 && flight < 4) {
        frame.current?.(4.16 + flight * 1.33);
        return;
      }
      const elapsed = t - state.typed;
      const strike = t < 0 ? 0 : Math.sin(Math.PI * Math.min(1, elapsed / .17));
      const hand = .82 - .8 * strike;
      frame.current?.(.32 + 3.81 * state.progress, {
        ...typingGesture(0), typing: strike, nod: strike, breath: Math.cos(t * 2),
        sway: Math.sin(t * 1.6), nearTap: state.near ? hand : .62, farTap: state.near ? .62 : hand,
      });
    };
    return playScene(!paused, state, draw, -1);
  }, [paused, visible]);

  return (
    <div ref={office} className="draft-office sector-scene is-writing" aria-hidden="true">
      <EditorialScene active={false} social={false} frameRef={frame} />
    </div>
  );
}
