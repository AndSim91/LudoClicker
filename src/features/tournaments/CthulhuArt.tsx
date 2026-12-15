import { useId, type CSSProperties } from "react";
import { CthulhuTeam } from "./CthulhuTeam";
import "../../styles/cthulhu.css";

type Scene = "idle" | "submerged" | "defeat" | "victory";
const sides = [-1, 1];
const tendrils = [
  "M16 191 C92 206 39 296 118 278 S152 200 198 224",
  "M27 187 C73 212 36 249 89 236 S138 159 175 184",
  "M8 203 C60 243 -5 280 72 306 S136 277 145 273",
  "M3 194 C-23 248 47 247 22 294 Q14 309 30 314",
];

function Wing() {
  return (
    <g>
      <path d="M37 219Q97 114 143 101L152 58L163 91Q203 52 302 40Q228 78 249 144Q182 121 173 189Q115 165 111 246Z" fill="#06202a" />
      <path d="M68 199Q136 69 299 41Q178 70 160 160Q164 116 171 105Q131 128 111 199L118 154Z" fill="#24605c" />
      <path d="M218 72Q190 90 177 144L186 105Z M225 81L210 121L212 102Z" fill="#0f3941" />
      <path d="M48 206Q155 54 302 40M153 99L152 58" stroke="#90dbb7" fill="none" strokeWidth="2" />
      <path d="M18 178Q126 165 151 257L218 270L232 343H0V208Z" fill="#031823" />
      <path d="M57 189L104 214L149 253L118 207Z M89 189L158 239L126 198Z M132 236L175 263L151 231Z" fill="#17494a" />
    </g>
  );
}

function Face({ id }: { id: string }) {
  return (
    <g className="abyss-face">
      <path fill={`url(#${id}-head)`} stroke="#63ae92" strokeWidth="2"
        d="M0 68C-61 68-93 99-69 161L-87 140L-72 190L-87 180L-56 229L0 251L56 229L87 180L72 190L87 140L69 161C93 99 61 68 0 68Z" />
      <path d="M-23 194L0 176L23 194L18 237L0 249L-18 237Z" fill="#010809" className="abyss-mouth" />
      {sides.map((side) => (
        <g key={side} transform={`scale(${side} 1)`}>
          <path d="M3 142L14 86L31 79L19 104Z M21 137L47 91L57 101L36 113Z M49 142L68 113L64 135Z" fill="#478675" opacity=".65" />
          <path d="M1 168L62 136L55 162L22 185Z M44 179L72 163L50 206Z" fill="#020f1b" />
          <path d="M9 160L56 143L47 152L14 168Z M29 181L55 174L43 187Z" fill="#4a8f79" />
          <path className="abyss-eye" d="M14 171L48 154Q41 177 14 171Z M50 168L60 160L54 171Z" fill="#ffda82" />
          <path d="M30 162L35 160L32 171Z" fill="#300e11" />
          {tendrils.map((d, index) => (
            <g key={d} className="abyss-tendril" style={{ "--i": index } as CSSProperties}>
              <path d={d} stroke="#02141f" strokeWidth={22 - index * 2} />
              <path d={d} stroke={index % 2 ? "#195653" : "#236c62"} strokeWidth={15 - index * 2} />
              <path d={d} stroke="#79c297" strokeDasharray="2 7" strokeWidth="3" />
            </g>
          ))}
        </g>
      ))}
    </g>
  );
}

/** Le orbite sulla luna dietro le rovine di R'lyeh. */
function Eclipse() {
  return (
    <g transform="translate(0 146)">
      <circle r="119" fill="#99dfc4" />
      <circle cy="-11" r="107" fill="#142137" />
      <circle r="129" stroke="#92efd4" strokeDasharray="1 9" strokeWidth="5" />
      <circle r="135" stroke="#d3bd81" />
      <path d="M0 -105 L62 85 L-100 -32 H100 L-62 85 Z" stroke="#82b3a5" strokeWidth="1.5" />
      {[20, -20].map((angle) => (
        <ellipse key={angle} rx="212" ry="81" transform={`rotate(${angle})`} stroke="#bfa9e7" opacity=".65" />
      ))}
      {Array.from({ length: 16 }, (_, i) => (
        <path key={i} transform={`rotate(${22.5 * i}) translate(0 -90)`} stroke="#e9cb8b" strokeWidth="1.6"
          d={["M-4 4L0 -5L4 4M0 0V7", "M-3 -5V5L4 0L-3 -3", "M-4 -1H4M0 -6V6L4 3", "M-4 4L4 -4M-2 -5L4 1"][i % 4]} />
      ))}
    </g>
  );
}

/** Un colonnato spezzato, parzialmente sommerso. */
function Pillar({ x, height, lean }: { x: number; height: number; lean: number }) {
  return (
    <g transform={`translate(${x} 288) rotate(${lean}) scale(${height / 140})`}>
      <path d="M-19 0L-16-134L-9-132L-5-139L4-135L8-124L16-127L20 0Z" fill="#051c28" />
      <path d="M7-125L16-127L20 0H8Z" fill="#155052" />
      <path d="M-16-134L-9-132L-5-139L4-135L8-124L16-127L18-53M11-89L12-22" stroke="#61aaa0" />
      <path d="M-19-114Q1-105 19-114V-105Q0-97-19-105Z M-21-26H21V-17H-21Z" fill="#123a41" />
      <path d="M-19-114Q1-105 19-114M-19-106Q1-98 19-106M-21-26H21" stroke="#48887c" strokeWidth="1.5" />
      <path d="M-1-91V-73M-7-84L-1-78L5-84M-5-68L-1-62L3-68M-1-56V-46" stroke="#92dfbd" strokeWidth="1.6" />
    </g>
  );
}

function SunkenCity({ id }: { id: string }) {
  return (
    <g transform="translate(-360 0)">
      <path fill={`url(#${id}-mist)`} d="M0 80H720V320H0Z" />
      <path d="M0 250Q141 236 248 257T465 253T720 246V320H0Z" fill="#287073" />
      {[[170, 265, .94], [251, 271, .55], [474, 271, .68], [556, 266, 1.1]].map(([x, y, scale]) => (
        <g key={x} transform={`translate(${x} ${y}) scale(${scale})`} fill="#145056">
          <path d="M-50 0V-18H-34V-28H-27V-49Q-9-56 0-90Q9-56 27-49V-28H34V-18H50V0Z" />
          <path d="M-28-42H28M-34-28H34M-24-50Q0-60 0-86" stroke="#438983" />
          <path d="M-20-32H21" stroke="#78b8a0" strokeWidth="6" strokeDasharray="2 7" />
        </g>
      ))}
      <path d="M0 256Q158 248 313 273T720 247V317H0Z" fill="#0c333f" />
      <path d="M226 262Q341 285 439 265M268 268H321M380 260H413" stroke="#569c94" strokeWidth="1.5" />
      {sides.map((side) => (
        <g key={side} transform={side === 1 ? "translate(720 0) scale(-1 1)" : undefined}>
          <Pillar x={132} height={side === 1 ? 83 : 67} lean={14} />
          <Pillar x={88} height={side === 1 ? 102 : 119} lean={6} />
          <Pillar x={38} height={side === 1 ? 170 : 151} lean={-5} />
          <path fill="#051c28" d="M0 258H64V269H114V278H170V288H214V304H0Z" />
          <path stroke="#2e6e6c" strokeWidth="2" d="M0 258H64M64 269H114M114 278H170" />
        </g>
      ))}
    </g>
  );
}

function OrderBanner() {
  return (
    <g transform="translate(-253 225) rotate(-6)">
      <path d="M0 -12V126 M-6 -4H58" stroke="#d6b071" strokeWidth="3" />
      <path d="M2 -3H55V63L48 60L45 69L32 62L27 78L15 69L2 75Z" fill="#071d31" stroke="#dbb875" strokeWidth="1.75" />
      <image href="/assets/ordine-emblem.webp" x="9" y="6" width="39" height="51" />
    </g>
  );
}

function OrderSeal() {
  return (
    <g transform="translate(0 145)">
      {sides.map((side) => (
        <g key={side} transform={`scale(${side} 1)`} fill="#70e1c2" stroke="#beffe9">
          <path d="M75-2Q174-12 276-104Q228-9 85 11Z" fillOpacity=".42" />
          <path d="M84 23Q169 13 231-34Q193 29 85 36Z" fillOpacity=".3" />
          <path d="M76 45Q137 50 177 24Q142 67 70 56Z" fillOpacity=".2" />
        </g>
      ))}
      <circle r="104" fill="#061c29" stroke="#90ecd0" />
      <circle r="97" stroke="#edd79f" strokeDasharray="1 7" strokeWidth="4" />
      <path d="M0-120 120 0 0 120-120 0Z" stroke="#ffd889" strokeWidth="2" />
      <image className="abyss-emblem" href="/assets/ordine-emblem.webp" x="-49" y="-63" width="98" height="128" />
      {Array.from({ length: 6 }, (_, index) => (
        <path key={index} transform={`rotate(${index * 60}) translate(0 -105)`}
          fill="#fff5c3" d="M0-13 3-3 10 0 3 3 0 13-3 3-10 0-3-3Z" />
      ))}
    </g>
  );
}

export function CthulhuArt({ mode }: { mode: Scene }) {
  const id = useId();
  const battle = mode === "defeat" || mode === "victory";
  return (
    <svg viewBox={battle ? "0 0 720 380" : "0 0 720 326"} aria-hidden="true" className={`abyss-art is-${mode}`} fill="none">
      <defs>
        <radialGradient id={id + "-sky"} cx=".5" cy=".45" r=".55">
          <stop stopColor="#92ecd2" /><stop offset=".48" stopColor="#267978" /><stop offset="1" stopColor="#051924" />
        </radialGradient>
        <linearGradient id={id + "-mist"} x2="0" y2="1">
          <stop stopColor="#52c0a3" stopOpacity="0" /><stop offset=".62" stopColor="#6abbac" stopOpacity=".42" />
          <stop offset="1" stopColor="#28818a" stopOpacity=".1" />
        </linearGradient>
        <linearGradient id={id + "-head"} x2="0" y2="1">
          <stop stopColor="#347c6d" /><stop offset=".52" stopColor="#0d3a40" /><stop offset="1" stopColor="#05131b" />
        </linearGradient>
      </defs>
      <path fill={`url(#${id}-sky)`} d="M0 0H720V380H0Z" />
      <g transform="translate(360 0)">
        {mode !== "submerged" && <Eclipse />}
        {Array.from({ length: 75 }, (_, i) =>
          <circle key={i} cx={(i * 73 % 676) - 338} cy={i * i * 19 % 206} r={i % 5 ? .7 : 1.5} fill="#e1fff0" />)}
        <SunkenCity id={id} />
        {mode === "submerged" ? <OrderSeal /> : <g className="abyss-ancient">
          {sides.map((side) => <g key={side} transform={`scale(${side} 1)`}><Wing /></g>)}
          <Face id={id} />
        </g>}
        {battle && [0, 1, 2].map((i) => (
          <ellipse key={i} className="abyss-roar" cx="0" cy="205" rx="70" ry="62" strokeWidth="5"
            stroke={mode === "defeat" ? "#ffc677" : "#cbfff1"} style={{ "--i": i } as CSSProperties} />
        ))}
        <path d="M-360 276L-225 298L-153 288L-48 314L96 293L172 296L244 281L360 288V380H-360Z" fill="#12505b" />
        {Array.from({ length: 19 }, (_, i) => <path key={i} d={`M${(i * 157 % 674) - 355} ${302 + i * 3}h${27 + i % 4 * 13}`} stroke="#559e97" strokeWidth="1.5" />)}
        <path d="M-360 364L-247 355L-89 333L111 333L227 353L360 364V380H-360Z" fill="#24535b" stroke="#7abaaa" />
        {battle && <OrderBanner />}
        {battle && <CthulhuTeam victory={mode === "victory"} />}
      </g>
    </svg>
  );
}
