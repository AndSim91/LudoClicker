import type { RefObject } from "react";
import { hitSeal, TEAM_SIZE } from "../../game/cthulhuRitual";
import type { CthulhuTiming, FormBranch } from "../../game/types";
import type { CthulhuLineup } from "./cthulhuLineup";

const trails: Record<FormBranch, string> = {
  "Spada Lunga": "M-170 44Q0 24 174-154Q51 11-170 44Z",
  "Doppia spada corta": "M-152 45Q8-10 115-126Q48-18-152 45ZM152 45Q-8-10-115-126Q-48-18 152 45Z",
  Staffa: "M-143 22C-235-116 152-177 162-65S-122 117-143 22C-90 97 165 9 149-66S-204-102-143 22Z",
};

function Response({ timing, branch }: { timing: CthulhuTiming; branch: FormBranch }) {
  if (!hitSeal(timing)) {
    return (
      <g className="seal-fracture" stroke="#ff997e" strokeWidth="4">
        <path d="M-25-67-11-34-25-13 9 5-6 28 18 70M9 5 26-18 38-10 61-29M-6 28-45 30-58 46" />
        <path d="M-82 21-112 33M69 52 96 76M50-64 75-95M-74-53-105-74" />
      </g>
    );
  }
  return (
    <g className="seal-surge">
      <path d={trails[branch]} fill="currentColor" stroke="#fff9d8" strokeWidth="2" />
      {timing === "perfect" && (
        <g fill="#fff5aa">
          {Array.from({ length: 14 }, (_, i) => <path key={i} transform={`rotate(${i * 360 / 14})`}
            d="M-3-80 0-135 3-80Z M9-119 14-137 15-119Z" />)}
        </g>
      )}
    </g>
  );
}

export function CthulhuSeal({ team, active, timings, feedback, ring, branch, playing, index }: {
  team: CthulhuLineup;
  active?: number;
  timings: CthulhuTiming[];
  playing: boolean;
  index: number;
  feedback?: CthulhuTiming;
  ring: RefObject<SVGGElement | null>;
  branch: FormBranch;
}) {
  return (
    <g transform={playing && active !== undefined ? "translate(0 253) scale(.88)" : "translate(0 295)"}
      color={active === undefined ? "#ffdc99" : team[active].profile.saber}>
      <circle r="77" fill="#04192c" fillOpacity=".87" stroke="#112f3a" strokeWidth="6" />
      <circle r="66" stroke="#85d2bd" strokeDasharray="1 6" strokeWidth="4" />
      <path d="M0-57 50-28V28L0 57-50 28V-28Z M0-57 50 28H-50ZM0 57-50-28H50Z"
        stroke="currentColor" strokeWidth="1.5" opacity=".56" />
      <image className="seal-icon" href="/assets/ordine-emblem.webp" x="-26" y="-35" width="52" height="70" />
      <text className="seal-now" textAnchor="middle" y="12" fontSize="34" fill="#fff5c3" fontWeight="700">Ora!</text>
      <circle className="seal-gold" r="77" stroke="#ffd076" strokeWidth="5" />
      {team.map(({profile: {id, saber}}, i) => {
        const wave = Math.floor(index / TEAM_SIZE);
        const slot = wave === 1 ? TEAM_SIZE - 1 - i : i;
        const mark = wave === 3 ? feedback : timings[wave * TEAM_SIZE + slot];
        const fill = mark ? hitSeal(mark) ? saber : "#fb8c78" : "#082438";
        return (
          <g key={id} transform={`rotate(${i * 60}) translate(0 -77)`}>
            <path d="M0-12 9 0 0 12-9 0Z" fill={i === active && !mark ? "#fff9d8" : fill}
              stroke={i === active ? saber : "#ffd98e"} strokeWidth={i === active ? 4 : 1.6} />
            {mark === "perfect" && <circle r="4" fill="white" />}
          </g>
        );
      })}
      {playing && !feedback && (
        <g ref={ring} className="seal-ring" transform="scale(2)" stroke="#aefff1" strokeWidth="3.5">
          <circle r="77" vectorEffect="non-scaling-stroke" />
          {[0, 90, 180, 270].map((angle) => (
            <path key={angle} d="M-5-81 0-76 5-81" transform={`rotate(${angle})`} strokeWidth="2" />
          ))}
        </g>
      )}
      {feedback && <Response timing={feedback} branch={branch} />}
    </g>
  );
}
