import { memo, useLayoutEffect, useRef } from "react";
import { DemoBout, type ShowFrame } from "../DemoBout";
import { playScene } from "../sceneMotion";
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
  const duel = useRef<ShowFrame>(null);
  const progress = useRef({ time: 20.95 });
  // Al cambio di allestimento ricolleghiamo i nuovi elementi senza riavviare la scena.
  useLayoutEffect(() => {
    const draw = bindPort(root.current!, duel.current!);
    return playScene(active, progress.current, draw, 21.4);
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
      <g id="pa-cast" fill="url(#pa-shade)" opacity=".73">
        <path
          transform="translate(675 256) scale(.83 .9)"
          d="M-19 0L42 11L58 17L85 19L94 18L127 24L142 20L133 17L94 14L66 8L19 0L9 0L43 8L-11 0Z"
        />
        <path
          transform="translate(826 256) scale(.83 .9)"
          d="M-27 0L42 13L65 14L87 20L104 19L114 24L146 28L151 24L140 19L114 18L79 10L32 0L18 0L43 9L-16 0Z"
        />
      </g>
      <g id="pa-duel" transform="translate(676.9 -35.5) scale(1.95)">
        <DemoBout ref={duel} live />
      </g>
      <Promenade setup={setup} />
      <Palms />
    </svg>
  );
});
