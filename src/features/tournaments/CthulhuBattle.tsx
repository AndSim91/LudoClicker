import type { CthulhuLineup } from "./cthulhuLineup";
import { useId, type CSSProperties, type ReactNode } from "react";
import { GreatOldOne, OrderSeal, RlyehPaint } from "./CthulhuArt";
import { Pier, Sea, StormSky, Tide } from "./CthulhuSea";
import { CthulhuTeam } from "./CthulhuTeam";
import { CthulhuWard } from "./CthulhuWard";
import "../../styles/cthulhu-battle.css";

function OrderBanner() {
  return (
    <g transform="translate(-358 284) rotate(-6) scale(1.48)">
      <path d="M0 -12V126 M-6 -4H58" stroke="#d6b071" strokeWidth="3" />
      <path d="M2 -3H55V63L48 60L45 69L32 62L27 78L15 69L2 75Z" fill="#071d31" stroke="#dbb875" strokeWidth="1.75" />
      <image href="/assets/ordine-emblem.webp" x="9" y="6" width="39" height="51" />
    </g>
  );
}

function Roar({ id }: { id: string }) {
  return (
    <g transform="translate(0 240)">
      <g className="abyss-breath">
        <ellipse rx="101" ry="73" fill={`url(#${id}-light)`} />
        <path d="M-21 0Q0-17 21 0L42 56H-42Z" fill="#ffdb85" />
      </g>
      {[0, 1, 2].map((i) => (
        <g key={i} className="abyss-roar" style={{ "--i": i } as CSSProperties}>
          <path d="M-225-75Q0 148 225-75Q0 180-225-75Z" fill="#ffdb8d" />
          <path d="M-190-20Q0 139 190-20" stroke="#fff9dc" strokeWidth="2" />
        </g>
      ))}
    </g>
  );
}

type BattleProps = { victory: boolean; team: CthulhuLineup; children?: never } | { victory?: never; team?: never; children: ReactNode };

export function CthulhuBattle({ victory, children, team }: BattleProps) {
  const id = useId();
  const scene = victory === undefined ? "ritual" : victory ? "victory" : "defeat";
  return (
    <svg viewBox="0 0 960 500" aria-hidden="true"
      className={`abyss-art abyss-battle is-${scene}`} fill="none">
      <RlyehPaint id={id} />
      <g transform="translate(480 0)">
        <g className="abyss-camera">
          <StormSky id={id} victory={!!victory} />
          <g transform="translate(0 -29) scale(1.32)">
            <GreatOldOne id={id} />
          </g>
          <Sea id={id} />
          {victory && <Tide id={id} />}
          {victory !== undefined && <Roar id={id} />}
          {victory && <g className="abyss-triumph"><OrderSeal /></g>}
          <path className="abyss-rain" fill={`url(#${id}-spray)`} d="M-555-170H555V510H-555Z" />
          <OrderBanner />
          <Pier />
          {victory === undefined ? children : (
            <>
              <CthulhuWard team={team} id={id} victory={victory} />
              <CthulhuTeam team={team} victory={victory} />
            </>
          )}
          {victory === false && <Tide id={id} />}
        </g>
      </g>
    </svg>
  );
}
