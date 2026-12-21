import { memo, useLayoutEffect, useRef } from "react";
import { playScene } from "../../sceneMotion";
import { useOnScreen } from "../../useOnScreen";
import { bindVedetta, shore } from "./paint";

export const Vedetta = memo(function Vedetta() {
  const [viewport, visible] = useOnScreen();
  const canvas = useRef<HTMLCanvasElement>(null);
  const progress = useRef({ time: 0 });

  useLayoutEffect(() => {
    const context = canvas.current?.getContext("2d");
    if (!context) return;
    const crest = new Image();
    const draw = bindVedetta(context, crest);
    const clock = progress.current;
    let last = clock.time;
    // Anche a movimento ridotto la medaglia deve ricevere lo stemma al caricamento.
    crest.onload = () => draw(last);
    crest.src = "/assets/orders/onde.webp";
    const stop = playScene(
      visible,
      clock,
      (time) => {
        last = time;
        draw(time);
      },
      6.4,
    );
    return () => {
      crest.onload = null;
      stop?.();
    };
  }, [visible]);

  return (
    <foreignObject {...shore} className="genoa-vedetta" pointerEvents="none">
      <div ref={viewport}>
        <canvas
          ref={canvas}
          width={shore.width * 2}
          height={shore.height * 2}
          style={{ display: "block", width: shore.width, height: shore.height }}
        />
      </div>
    </foreignObject>
  );
});
