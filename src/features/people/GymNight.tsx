import { useId } from "react";
import { GenoaHarbor } from "../harbor/GenoaHarbor";
import { frameHarbor } from "../harbor/harborGeometry";
import { DOME } from "./gymView/gymWindows";

// La cupola è molto larga. Avviciniamo la luna e teniamo la torre intera sotto l'arco.
const shore = frameHarbor(324, -152, 260);
const sky = frameHarbor(-185, -166, 1064, { left: DOME.x, top: DOME.y, bottom: DOME.y + DOME.h });

const bursts = [
  [72, -111, 21, "#ffb953", -1.1],
  [444, -117, 18, "#78edff", -3.4],
  [185, -111, 23, "#ffa1c3", -5.7],
  [636, -98, 14, "#ffe493", -7.3],
] as const;

const harborBursts = [
  [378, 110, 82, "#ffc471", -.9],
  [975, 176, 75, "#61daff", -2.7],
  [554, 313, 62, "#ffd582", -4.5],
  [1060, 302, 70, "#ffa978", -6.4],
] as const;

function Fireworks({ wide }: { wide: boolean }) {
  const rays = useId();
  return (
    <>
      <defs>
        <g id={rays} strokeLinecap="round" fill="none">
          {Array.from({ length: 28 }, (_, i) => {
            const a = i * Math.PI / 14;
            const r = 43 - i * 7 % 13;
            const x = r * Math.cos(a), y = r * Math.sin(a);
            return (
              <path key={i} d={`M${x * .25} ${y * .25}Q${x * .78} ${y * .78} ${x} ${y + 6}`}
                stroke={i % 4 === 1 ? "#fff6d8" : "currentColor"} strokeWidth={i % 3 ? 1.4 : 2}
                strokeDasharray="1 3 2 2 11 3 3 3 1 4" />
            );
          })}
          <circle r="3" fill="#fffae5" />
        </g>
      </defs>
      {(wide ? harborBursts : bursts).map(([x, y, radius, color, delay]) => (
        <g key={x} transform={`translate(${x} ${y}) scale(${radius / 42})`} color={color}>
          <g className="gym-firework" style={{ animationDelay: `${delay}s` }}>
            <circle r="45" fill="url(#gym-spark-halo)" opacity=".34" />
            <use href={`#${rays}`} />
            <use href={`#${rays}`} transform="rotate(6) scale(.5)" opacity=".82" />
          </g>
        </g>
      ))}
    </>
  );
}

export function GymCelebration({ wide = false }: { wide?: boolean }) {
  const distance = wide ? 208 : 58;
  return (
    <>
      <Fireworks wide={wide} />
      <g transform={wide ? "translate(772 583) scale(2)" : "translate(320 -52)"}>
        <g className="gym-signal">
          <path d={`M-3 0L-23 -${distance}H23L3 0Z`} fill="url(#gym-signal-rays)" />
          <path d={`M-1 0L-14 -${distance}H12L1 0Z`} fill="url(#gym-signal-rays)" opacity=".46" />
          <g transform={`translate(0 -${distance})`}>
            <g className="gym-projection">
              <ellipse rx="55" ry="40" fill="url(#gym-aurora)" />
              <circle r="23" fill="#18618c" fillOpacity=".87" stroke="#baf5ff" strokeOpacity=".53" />
              <image href="/assets/orders/onde.webp" x="-14" y="-18" width="28" height="36" preserveAspectRatio="xMidYMid meet" />
            </g>
          </g>
        </g>
        <ellipse rx="24" ry="14" fill="url(#gym-aurora)" />
      </g>
    </>
  );
}

export function GymNight() {
  return (
    <g className="gym-night">
      <defs>
        <linearGradient id="gym-cloud-edge">
          <stop stopColor="black" /><stop offset=".065" stopColor="white" />
        </linearGradient>
        <mask id="gym-clouds" maskUnits="userSpaceOnUse" x="-185" y="-154" width="1064" height="110">
          <rect x="-185" y="-154" width="1064" height="110" fill="url(#gym-cloud-edge)" />
        </mask>
        <linearGradient id="gym-sky-edge">
          <stop stopColor="black" /><stop offset=".10" stopColor="white" />
          <stop offset=".86" stopColor="white" /><stop offset="1" stopColor="black" />
        </linearGradient>
        <linearGradient id="gym-sky-top" x2="0" y2="1">
          <stop stopColor="black" /><stop offset="1" stopColor="black" stopOpacity="0" />
        </linearGradient>
        <mask id="gym-shore" maskUnits="userSpaceOnUse" {...shore.frame}>
          <rect {...shore.frame} fill="url(#gym-sky-edge)" />
          <rect {...shore.frame} height="35" fill="url(#gym-sky-top)" />
        </mask>
        <linearGradient id="gym-beacon">
          <stop stopColor="#fff5c3" stopOpacity=".82" /><stop offset="1" stopColor="#ffe7ad" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="gym-signal-rays" x1="0" y1="1" x2="0" y2="0">
          <stop stopColor="#c9faff" stopOpacity=".66" /><stop offset="1" stopColor="#78d8ff" stopOpacity="0" />
        </linearGradient>
        <radialGradient id="gym-aurora">
          <stop stopColor="#d1ffff" stopOpacity=".65" /><stop offset=".45" stopColor="#5ad6ff" stopOpacity=".47" />
          <stop offset="1" stopColor="#4a8dff" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="gym-spark-halo">
          <stop stopColor="#fff7ac" /><stop offset="1" stopColor="#ff9e65" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect x="-240" y="-154" width="1120" height="110" fill="#061a34" />
      <g mask="url(#gym-clouds)">
        <GenoaHarbor {...sky.frame} bounds={sky.bounds} lights="stars" water={false} />
      </g>
      <g mask="url(#gym-shore)">
        <GenoaHarbor {...shore.frame} lights={false} water={false} />
      </g>
      <g className="gym-lanterna" transform={`translate(${shore.lamp.x} ${shore.lamp.y})`}>
        <path className="gym-lantern-beam" d="M0 -1.5L143 -18V16L0 1.5Z" fill="url(#gym-beacon)" />
        <circle r="16" fill="url(#gym-spark-halo)" />
        <circle r="1.8" fill="#fff5c5" />
      </g>
      <GymCelebration />
    </g>
  );
}
