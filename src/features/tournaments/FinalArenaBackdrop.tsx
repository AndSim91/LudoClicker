import { memo, useId } from "react";
import { TOURNAMENT_DEFINITIONS } from "../../content/tournaments";
import type { TournamentLevel } from "../../game/types";
import { ArenaFloor } from "./ArenaFloor";
import { AcademyHall, SchoolHall } from "./halls/SchoolHalls";
import { Stadium } from "./halls/Stadium";
import { ChroniclesHall } from "./halls/ChroniclesHall";

/** Il fondale ha un ciclo proprio, indipendente dagli aggiornamenti di Servizio. */
export const FinalArenaBackdrop = memo(function FinalArenaBackdrop({ level }: { level: TournamentLevel }) {
  const id = useId();
  return (
    <g className={`fd-hall is-${level}`}>
      <defs>
        <linearGradient id={id + "-shade"} x2="0" y2="1">
          <stop stopColor="#030b1a" stopOpacity="0" />
          <stop offset="1" stopColor="#020c1f" stopOpacity=".73" />
        </linearGradient>
        <linearGradient id={id + "-header"} x2="0" y2="1">
          <stop stopColor="#020612" stopOpacity=".96" />
          <stop offset=".6" stopColor="#031021" stopOpacity=".76" />
          <stop offset="1" stopColor="#061021" stopOpacity="0" />
        </linearGradient>
        <radialGradient id={id + "-light"}>
          <stop stopColor="#fffde1" stopOpacity=".9" />
          <stop offset=".2" stopColor="#ffdc82" stopOpacity=".52" />
          <stop offset="1" stopColor="#ff9832" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="640" height="300" fill="#030f22" />
      {level === "school" && <SchoolHall id={id} />}
      {level === "academy" && <AcademyHall id={id} />}
      {(level === "national" || level === "champions") && <Stadium id={id} international={level === "champions"} />}
      {level === "chronicles" && <ChroniclesHall id={id} />}
      {level !== "school" && <rect y="83" width="640" height="85" fill={`url(#${id}-shade)`} />}
      {level !== "school" && level !== "academy" && <ArenaFloor level={level} />}
      <rect width="640" height="40" fill={`url(#${id}-header)`} opacity={level === "national" || level === "champions" ? .48 : .88} />
      <text className={level === "chronicles" ? "fd-title is-chronicles" : "fd-title"} x="320" y="23" textAnchor="middle">
        {TOURNAMENT_DEFINITIONS[level].label.toUpperCase()}
      </text>
    </g>
  );
});
