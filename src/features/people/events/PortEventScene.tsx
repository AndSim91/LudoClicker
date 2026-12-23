import { memo, useLayoutEffect, useRef } from "react";
import { DemoBout, type ShowFrame } from "../DemoBout";
import { useGameTimeSource } from "../../../game/GameTimeContext";
import { playSectorScene } from "../sceneMotion";
import type { EventSetup } from "./eventSetup";
import { Gazebo } from "./Gazebo";
import { PortoAntico, Palms } from "./PortoAntico";
import { Promenade } from "./Promenade";
import { bindPort } from "./portMotion";
import "./port.css";

export const PortEventScene = memo(function PortEventScene({
  active,
  ...setup
}: EventSetup & { active: boolean }) {
  const root = useRef<SVGSVGElement>(null);
  const paused = useGameTimeSource()?.isPaused;
  const duel = useRef<ShowFrame>(null);
  const progress = useRef({ time: 20.95 });
  // Al cambio di allestimento ricolleghiamo i nuovi elementi senza riavviare la scena.
  useLayoutEffect(() => {
    const port = bindPort(root.current!, duel.current!);
    const stop = playSectorScene(root.current!, active && !paused, progress.current, port.draw, paused ? progress.current.time : 21.4);
    return () => {
      stop?.();
      port.disconnect();
    };
  });

  return (
    <svg className="port-event" ref={root} viewBox="0 0 1200 316" aria-hidden="true">
      <PortoAntico />
      <ellipse cx="751" cy="254" rx="192" ry="38" fill="#94675a" opacity=".27" />
      <ellipse
        cx="751"
        cy="254"
        rx="188"
        ry="36"
        fill="#ffe2b6"
        fillOpacity=".29"
        stroke="#fff4d6"
        strokeWidth="3.3"
        strokeDasharray="66 2 38 1"
      />
      {setup.arena && (
        <g id="pa-arena">
          <ellipse
            cx="751"
            cy="254"
            rx="192"
            ry="38"
            fill="#0c425f"
            stroke="#132f4d"
            strokeWidth="4"
          />
          <ellipse
            cx="751"
            cy="254"
            rx="185"
            ry="34.5"
            fill="#286a82"
            stroke="#a8eaca"
            strokeWidth="2.2"
          />
          <ellipse
            cx="751"
            cy="254"
            rx="174"
            ry="31.7"
            fill="none"
            stroke="#e5d090"
            strokeWidth="1.25"
            opacity=".92"
          />
          <use href="#pa-school" transform="translate(751 255) scale(1.7 .4)" opacity=".84" />
          <path
            d="M624 235L697 274M804 274L883 235"
            stroke="#e7ffff"
            strokeWidth="1.2"
            opacity=".42"
          />
        </g>
      )}

      <Gazebo setup={setup} />
      {/* Proietta la coppia del fotogramma corrente attorno alla linea dei piedi. */}
      <use id="pa-cast" href="#pa-duel" transform="translate(0 257) matrix(1 0 -.84 -.16 0 0) translate(0 -257)"
        filter="brightness(.12)" opacity=".26" />
      <g id="pa-duel" transform="translate(676.9 -35.5) scale(1.95)">
        <DemoBout ref={duel} live />
      </g>
      <Promenade setup={setup} />
      <Palms />
    </svg>
  );
});
