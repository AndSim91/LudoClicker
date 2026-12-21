import { useId, type ReactNode } from "react";
import type { WindowBounds } from "./harborGeometry";

// Riflessi allineati alle finestre e alle luci delle banchine.
const lights = [228, 256, 281, 307, 331, 356, 389, 402, 451, 488, 508, 558, 589,
  610, 636, 689, 716, 765, 787, 810, 864, 899, 963, 1002, 1044, 1116, 1185, 1232, 1274, 1310, 1378, 1418];
const ripples = lights.map((x, i) => Array.from({ length: 18 }, (_, j) => {
  const y = 614 + j * 7 + (i * 3) % 7;
  if ((x < 260 || x > 1340) && y > 685) return "";
  return `M${x + Math.round(Math.sin(i * 3 + j * 21) * (4 + .7 * j))} ${y}h${4 + (j * 17 + i) % 15}`;
}).join(""));

function Ferry() {
  return (
    <g className="genoa-ferry">
      <g className="genoa-bob">
        <path d="M-78 3H78M-73 9H70M-68 17H62M-55 22H51" stroke="#03132e" strokeWidth="5" opacity=".58" />
        <path d="M-43 5H-11M-33 11H-17M42 13H63M35 21H57M-29 28H-5" stroke="#ffbf4b" strokeWidth="2" opacity=".64" />
        <path d="M-102 -21L-78 -17 -61 -31H-7L-1 -26H76L80 -6L68 0H-81Z" fill="#06102a" />
        <path d="M-100 -20L-63 -16H78L77 -4H-82Z" fill="#8db3cb" />
        <path d="M-64 -16V-36H-15V-31H61V-16Z" fill="#c6dae7" />
        <path d="M-47 -54V-34M-53 -47H-38M-70 -34H-22" stroke="#092440" strokeWidth="2" />
        <path d="M20 -30L25 -49H43L38 -30Z" fill="#103363" />
        <path d="M27 -41H36" stroke="#efab46" strokeWidth="6" />
        <path d="M-67 -27H61M-69 -20H68" stroke="#142c4d" strokeWidth="4" />
        <path d="M-65 -27H59M-65 -20H63" stroke="#ffe597" strokeWidth="2.5" strokeDasharray="4 2" />
        <path d="M-60 -12H65" stroke="#102849" strokeWidth="2" strokeDasharray="2 5" />
        <circle cx="-47" cy="-53" r="2" fill="#fff0b0" />
        <path d="M-101 1L-85 -3L-69 0H37" stroke="#bcefff" strokeWidth="2" fill="none" />
        <path className="genoa-wake" d="M59 1H201M80 5H164M75 9H135" stroke="#c0f7ff" strokeWidth="2" strokeDasharray="15 6 3 6" />
      </g>
    </g>
  );
}

// Due periodi identici permettono lo scorrimento continuo delle creste.
const crest = "c132 -11 141 -43 257 -34s171 48 271 32s110 10 192 2";
const wave = `M0 0${crest.repeat(3)}`;

// Margini per tutta la corsa, compresi spessori e spruzzi. Conserviamo
// gli indici originali: i tempi dei riflessi dipendono dalla loro posizione.
const rippleReach = 40; // scarto 16 + tratto 18 + traslazione 4 + bordo 2
const crestReach = 56; // punto di controllo più alto a -47, più spruzzi e margine
const crests = [
  { y: 779, color: "#074363" },
  { y: 811, color: "#08557b" },
  { y: 843, color: "#04284a" },
];

export function HarborWater({ rockyShore, waves = true, bounds }: { rockyShore?: ReactNode; waves?: boolean; bounds?: WindowBounds }) {
  return (
    <>
      {ripples.map((d, i) => (!bounds || lights[i] + rippleReach >= bounds.left) && (
        <path key={i} d={d} className="genoa-ripple" stroke={i % 3 ? "#ffe596" : "#81fbff"}
          strokeWidth="2.7" style={{ animationDelay: `${-i * .71}s` }} />
      ))}
      <Ferry />
      {rockyShore}
      {waves && <Waves clearShore={!!rockyShore} bottom={bounds?.bottom} />}
    </>
  );
}

function Waves({ clearShore, bottom = Infinity }: { clearShore: boolean; bottom?: number }) {
  const id = useId();
  return (
    <g className="genoa-waves" mask={clearShore ? `url(#${id}-inlet)` : undefined}>
      {clearShore && (
        <defs>
          <linearGradient id={id} gradientUnits="userSpaceOnUse" x1="238" x2="397" y1="0" y2="0">
            <stop stopColor="black" />
            <stop offset=".41" stopColor="#161616" />
            <stop offset="1" stopColor="white" />
          </linearGradient>
          <mask id={id + "-inlet"} maskUnits="userSpaceOnUse" x="0" y="0" width="1440" height="810">
            <rect width="1440" height="810" fill={`url(#${id})`} />
          </mask>
        </defs>
      )}
      {crests.map(({ y, color }, i) => y - crestReach <= bottom && (
        <g key={y} transform={`translate(0 ${y})`}>
          <g className="genoa-wave" style={{ animationDuration: `${13 - i * 2}s`, animationDelay: `${-3.7 * i}s`,
            animationDirection: i % 2 ? "reverse" : "normal" }}>
            <path d={`${wave}v115H0Z`} fill={color} />
            <g stroke="#7eeaff" fill="none">
              <path d={wave} strokeWidth="2.5" opacity=".69" />
              <path d={wave} transform="translate(0 11)" strokeWidth="3" opacity=".36" strokeDasharray="70 8 6 10" />
              <path d={wave} transform="translate(0 16)" strokeDasharray="16 14 2 13" opacity=".53" />
            </g>
            {[0, 720, 1440].map(x => (
              <g key={x} transform={`translate(${x} 0)`}>
                <path fill="#d2fff9" d="M129 -21L157 -27L165 -26L174 -31L187 -30L195 -34L212 -33L215 -38L226 -34L235 -37
                  L241 -35L251 -38L258 -34L277 -34L281 -31L309 -28L270 -27L276 -29L247 -28L240 -31L211 -27L220 -30L171 -24L179 -27Z" />
                <path className="genoa-spray" fill="none" stroke="#dcfdff" strokeWidth="2.4" strokeDasharray="3 8 6 16"
                  d="M157 -33Q207 -47 281 -39M180 -22L233 -27L297 -25" />
              </g>
            ))}
          </g>
        </g>
      ))}
    </g>
  );
}
