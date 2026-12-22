import { memo, useEffect, useLayoutEffect, useRef, useState } from "react";
import { playScene } from "../../sceneMotion";
import { useOnScreen } from "../../useOnScreen";
import { bindVedetta, shore } from "./paint";
import { scale } from "./pose";
import "./vedetta.css";

export const Vedetta = memo(function Vedetta({ onPet }: { onPet?: () => void }) {
  const [viewport, visible] = useOnScreen();
  const canvas = useRef<HTMLCanvasElement>(null);
  const target = useRef<SVGEllipseElement>(null);
  const progress = useRef({ time: 0 });
  const head = useRef({ x: 0, y: 0 });
  const [heart, setHeart] = useState<{ x: number; y: number; key: number } | null>(null);

  function pet() {
    const { x, y } = head.current;
    setHeart((previous) => ({ x, y, key: (previous?.key ?? 0) + 1 }));
    onPet?.();
  }

  // Con movimento ridotto il cuore resta fermo e non emette animationend.
  useEffect(() => {
    if (!heart) return;
    const timer = window.setTimeout(() => setHeart(null), 1200);
    return () => window.clearTimeout(timer);
  }, [heart]);

  useLayoutEffect(() => {
    const context = canvas.current?.getContext("2d");
    if (!context) return;
    const crest = new Image();
    const paint = bindVedetta(context, crest);
    const clock = progress.current;
    let last = clock.time;
    // Il bersaglio segue la posa realmente disegnata, anche nei salti e a movimento ridotto.
    function draw(time: number) {
      last = time;
      const { x, y, headX, headY, sit } = paint(time);
      target.current?.setAttribute("transform", `translate(${x} ${y - 10 - 5 * sit})`);
      head.current.x = x + headX * scale;
      head.current.y = y + Math.min(-12, headY * scale) - 46;
    }
    // Anche a movimento ridotto la medaglia deve ricevere lo stemma al caricamento.
    crest.onload = () => draw(last);
    crest.src = "/assets/orders/onde.webp";
    const stop = playScene(visible, clock, draw, 6.4);
    return () => {
      crest.onload = null;
      stop?.();
    };
  }, [visible]);

  return (
    <>
      <foreignObject {...shore} className="genoa-vedetta" pointerEvents="none" aria-hidden="true">
        <div ref={viewport}>
          <canvas
            ref={canvas}
            width={shore.width * 2}
            height={shore.height * 2}
            style={{ display: "block", width: shore.width, height: shore.height }}
          />
        </div>
      </foreignObject>
      <ellipse ref={target} className="vedetta-touch" role="button" aria-label="Accarezza Vedetta"
        tabIndex={0} rx="51" ry="36" fill="transparent" stroke="transparent" vectorEffect="non-scaling-stroke"
        onPointerDown={(event) => event.currentTarget.setPointerCapture(event.pointerId)}
        onClick={(event) => { event.stopPropagation(); pet(); }}
        onDoubleClick={(event) => event.stopPropagation()}
        onKeyDown={(event) => {
          if (event.key !== "Enter" && event.key !== " ") return;
          event.preventDefault();
          if (!event.repeat) pet();
        }} />
      {heart && (
        <g key={heart.key} transform={`translate(${heart.x} ${heart.y})`} pointerEvents="none" aria-hidden="true">
          <g className="vedetta-heart">
            <path d="M0 16C-6 10-19 2-19-7C-19-18-6-21 0-12C6-21 19-18 19-7C19 2 6 10 0 16Z"
              fill="#ff4168" stroke="#fff1d2" strokeWidth="2.6" strokeLinejoin="round" />
            <path d="M-13-7Q-12-12-8-11" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
          </g>
        </g>
      )}
    </>
  );
});
