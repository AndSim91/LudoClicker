import type { CSSProperties } from "react";
import { SunkenCity } from "./CthulhuArt";

const bolts = [
  "M-324-4-367 77-354 74-401 154-388 150-447 231M-367 77-406 96-423 130",
  "M364-8 347 39 362 37 318 96 340 90 291 174M325 116 364 129 380 147 414 154",
];

export function StormSky({ id, victory }: { id: string; victory: boolean }) {
  return (
    <>
      <defs>
        <radialGradient id={id + "-storm"} cx=".5" cy=".78" r=".7">
          <stop stopColor="#b6ffe3" /><stop offset=".4" stopColor="#1f8d8a" />
          <stop offset=".77" stopColor="#11405b" /><stop offset="1" stopColor="#030e20" />
        </radialGradient>
        <radialGradient id={id + "-dawn"} cx=".5" cy=".85" r=".77">
          <stop stopColor="#fffcc2" /><stop offset=".38" stopColor="#ffc279" />
          <stop offset=".68" stopColor="#967095" /><stop offset="1" stopColor="#092d49" />
        </radialGradient>
        <linearGradient id={id + "-ocean"} x2="0" y2="1">
          <stop stopColor="#287d83" /><stop offset=".55" stopColor="#0d364b" /><stop offset="1" stopColor="#031325" />
        </linearGradient>
        <linearGradient id={id + "-breaker"} gradientUnits="userSpaceOnUse" x1="0" y1="-108" x2="0" y2="140">
          <stop stopColor="#94ffe0" /><stop offset=".24" stopColor="#229896" />
          <stop offset=".65" stopColor="#0c465c" /><stop offset="1" stopColor="#091e35" />
        </linearGradient>
        <linearGradient id={id + "-wash"} gradientUnits="userSpaceOnUse" x1="0" y1="-15" x2="0" y2="170">
          <stop stopColor="#92ffe4" /><stop offset=".23" stopColor="#1f999b" />
          <stop offset="1" stopColor="#073853" stopOpacity="0" />
        </linearGradient>
        <radialGradient id={id + "-light"}>
          <stop stopColor="#fffdda" /><stop offset=".25" stopColor="#ffde88" stopOpacity=".84" />
          <stop offset="1" stopColor="#ff8d3e" stopOpacity="0" />
        </radialGradient>
        <pattern id={id + "-spray"} width="143" height="106" patternUnits="userSpaceOnUse" patternTransform="rotate(22)">
          <path stroke="#bafbf2" strokeLinecap="round" d="M12 5v8M75 26v14M42 53v19M113 61v9M4 75v20M101 12v4M57 94v6M128 25v15M82 84v12" />
          <path stroke="#ecfff9" strokeWidth="2" d="M30 33v2M123 76v4M67 71v2M92 7v2" />
        </pattern>
      </defs>
      <rect x="-520" y="-25" width="1040" height="440" fill={`url(#${id}-storm)`} />
      {victory && <path className="abyss-dawn" d="M-520-25H520V415H-520Z" fill={`url(#${id}-dawn)`} />}
      <g className="abyss-clouds">
        {[-1, 1].map((side) => (
          <g key={side} transform={`scale(${side} 1)`} fill="#04192c" opacity=".58">
            <path d="M0-15H560V166L414 138H216L375 112Q377 84 289 93L121 78Q315 55 223 42L0 21Z" />
            <path d="M192 182 471 147 533 194 415 185 313 168ZM-31 16 112 4 216 27 120 22 107 34Z" />
            <path d="M394 115 452 98 539 109M317 156 488 143M224 97 335 100" stroke="#90d5d8" opacity=".4" />
          </g>
        ))}
      </g>
      <g className="abyss-lightning" stroke="#d8ffff" strokeWidth="2" strokeLinejoin="round">
        {bolts.map((d) => <path key={d} d={d} />)}
      </g>
      <g transform="translate(0 -38) scale(1.37)"><SunkenCity id={id} /></g>
    </>
  );
}

function Breaker({ id }: { id: string }) {
  const lip = "M-520-8Q-440 0-369-57C-288-131-213-123-170-51Q-208-67-218-44C-226-21-148 32 0 6";
  return (
    <>
      <path d={lip + "V700H-520Z"} fill={`url(#${id}-breaker)`} />
      <path d={lip} stroke="#b9fff0" strokeWidth="4" />
      <path fill="#d2fff5" d="M-427-19Q-400-45-382-42C-372-67-349-73-340-67Q-331-95-301-97Q-271-125-255-103Q-221-114-199-78Q-174-76-163-46L-188-57-193-42-204-53-230-45Q-225-67-209-70L-247-66-232-76Q-271-81-296-58L-289-73Q-359-16-427-19Z" />
      <path d="M-469 33Q-331 9-261-55Q-306-1-373 19M-236-40Q-267 36-83 40M-345 54Q-246 54-210 97M-414 71Q-276 19-245-19"
        stroke="#86dfd1" strokeWidth="2" opacity=".7" />
      <path fill="#84e9d9" d="M-265-20Q-303 21-395 38L-352 36-434 76Q-353 48-319 47L-330 41Q-273 26-265-20ZM-247-27Q-272 47-66 89L-139 64-106 65Q-227 34-247-27Z" opacity=".55" />
      {Array.from({ length: 19 }, (_, i) => (
        <ellipse key={i} cx={-400 + i * 15} cy={-128 + (i * 43 % 64)} rx={1 + i % 4} ry={2 + i % 5} fill="#b9fff0" />
      ))}
    </>
  );
}

export function Sea({ id }: { id: string }) {
  const ripple = "M-490 413Q-312 321-205 387Q-124 434 0 385";
  return (
    <>
      <path d="M-500 319Q-342 296-193 318T130 319Q315 289 500 315V510H-500Z" fill={`url(#${id}-ocean)`} />
      {[-1, 1].map((side) => (
        <g key={side} transform={`scale(${side} 1)`}>
          <g className="abyss-swell"><Breaker id={id} /></g>
          <path d={ripple + "V510H-490Z"} fill="#115266" />
          <path d={ripple} stroke="#56beba" strokeWidth="3" />
          <path d="M-368 352Q-298 349-235 379L-283 367-270 374-354 363ZM-414 376Q-389 369-337 368L-367 378Z" fill="#9ae2d7" />
        </g>
      ))}
      {Array.from({ length: 32 }, (_, i) =>
        <path key={i} d={`M${(i * 197 % 844) - 445} ${327 + i * 3}l${29 + i % 4 * 13} -2`} stroke="#b2ecdb" opacity=".45" strokeWidth="1.7" />)}
    </>
  );
}

export function Pier() {
  return (
    <g>
      <path d="M-520 489-288 435-85 410H85L288 435 520 489V540H-520Z" fill="#0c2739" stroke="#9cdec5" strokeWidth="4" />
      <path d="M-480 499-283 447-81 420H81L283 447 480 499" stroke="#bd9b60" strokeWidth="2" />
      <path d="M-216 428-357 501M-132 419-213 501M-49 411-79 501M45 411 82 501M121 418 215 501M201 427 352 501M-401 466H400" stroke="#031325" strokeWidth="4" />
      <ellipse cy="457" rx="146" ry="33" stroke="#45827e" strokeWidth="2" />
      <ellipse cy="457" rx="135" ry="29" stroke="#477975" strokeWidth="5" strokeDasharray="1 9" />
      <path d="M-165 457 0 432 165 457 0 485Z" stroke="#c6a665" strokeWidth="1.4" />
      <image href="/assets/ordine-emblem.webp" x="-26" y="436" width="52" height="40" preserveAspectRatio="none" />
    </g>
  );
}

export function Tide({ id }: { id: string }) {
  const foam = "M-514 28Q-313 99-150 18Q-43-32 0-14Q81-17 219 52T514 13";
  return (
    <g className="abyss-flood">
      {[-1, 1].map((side) => <g key={side} transform={`scale(${side} 1)`}><Breaker id={id} /></g>)}
      <path d={foam + "V211H-514Z"} fill={`url(#${id}-wash)`} />
      <path d={foam} stroke="#dafffa" strokeWidth="5" />
      {Array.from({ length: 28 }, (_, i) => (
        <g key={i} transform={`translate(${i * 34 - 458} 0)`}>
          <path className="abyss-spray" style={{ "--i": i % 5 } as CSSProperties}
            d="M0 0-8-27-3-31ZM-13 3-27-12-25-15ZM6-9 10-43 15-46Z" fill="#aefff1" />
        </g>
      ))}
    </g>
  );
}
