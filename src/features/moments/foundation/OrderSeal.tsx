import { ease, phase, pulse } from "../../people/sceneMotion";
import { bell, goldTime, light, points, SCALE, sparks } from "./sequence";

const metal = ["#ffdf83", "#fffde4", "#ffe997", "#ffc652", "#d87b1c", "#fff0ae", "#eab042"];
const defs = (
  <defs>
    <linearGradient id="fn-metal" x1=".08" y1=".17" x2=".93" y2=".94">
      {metal.map((color, i) => <stop key={color} offset={[0, .21, .4, .52, .72, .92, 1][i]} stopColor={color} />)}
    </linearGradient>
    <linearGradient id="fn-sheen" x1="0" x2="1" y2=".17">
      <stop stopColor="white" stopOpacity="0" /><stop offset=".5" stopColor="white" />
      <stop offset="1" stopColor="white" stopOpacity="0" />
    </linearGradient>
    <mask id="fn-symbol" style={{ maskType: "alpha" }}>
      <image href="/assets/ordine-emblem.webp" width="184" height="240" />
    </mask>
    <filter id="fn-halo" x="-35%" y="-30%" width="170%" height="160%">
      <feDropShadow dx="0" dy="0" stdDeviation="7" floodColor="#ff9d38" />
      <feDropShadow dx="0" dy="0" stdDeviation="1.1" floodColor="#ffce55" />
    </filter>
  </defs>
);

function Radiance({ t }: { t: number }) {
  const ring = phase(4.92, 6.31, t);
  const radius = 553 - 540 * (1 - ring) ** 2;
  const sun = pulse(4.19, 5.28, 5.48, 6.93, t);
  return (
    <g style={{ mixBlendMode: "screen" }}>
      <ellipse cx="600" cy="313" rx="412" ry="313" fill={light.gold} opacity={.18 * sun} />
      <ellipse cx="600" cy="410" rx="238" ry="158" fill={light.gold} opacity={.45 * sun + .24 * ease(4.16, 5.16, t)} />
      <g transform="translate(600 286)" fill="none" stroke="#ffdca4" opacity={.67 * Math.sin(Math.PI * Math.sqrt(ring))}>
        <circle r={radius} /><circle r={radius * 1.04} opacity=".45" />
      </g>
      {Array.from({ length: 80 }, (_, i) => {
        const wave = Math.sin(Math.PI * phase(4.58, 6.3, t - (i % 11) * .047));
        if (wave < .005) return null;
        return <path key={i} transform={`translate(600 282) rotate(${i * 137.5})`}
          d={`M44 0L${107 + (170 + i * 43 % 290) * wave} ${i % 4 ? -1.6 : -9}V0Z`}
          fill="url(#fn-sheen)" opacity={.095 * wave} />;
      })}
      {sparks.map(({ depth, offset, radius, angle }, i) => {
        const { x, y } = points[i % points.length];
        const start = 4.26 + (500 - y) * .0019 + .18 * offset;
        const u = phase(start, start + 1.09 + depth * 1.46, t);
        if (!u || u >= 1) return null;
        const travel = 1 - (1 - u) ** 2;
        const direction = Math.atan2(y - 290, x - 600) + (angle - Math.PI) * .45;
        const px = x + Math.cos(direction) * (47 + offset * 247) * travel + 9 * Math.sin(6 * u + i);
        const py = y + Math.sin(direction) * (18 + 167 * offset) * travel - 53 * u + 83 * u * u;
        return (
          <g key={i} transform={`translate(${px} ${py})`} fill={i % 3 ? "#ffdb85" : "#fff7dd"}
            opacity={(1 - u) ** .63 * ease(0, .1, u) * (1 - ease(465, 552, py))}>
            <circle r="6" fill={light.gold} opacity=".78" />
            {i % 5 === 0 ? <use href="#fn-pin" transform={`scale(${5 + depth * 3})`} /> : <circle r={radius} />}
          </g>
        );
      })}
    </g>
  );
}

export function OrderSeal({ time }: { time: number }) {
  const t = goldTime(time);
  const y = (784 - 910 * phase(4.23, 5.32, t)) / 3;
  const tip = bell((t - 5.156) / .18);
  const shine = ease(4.79, 5.39, t);
  return (
    <>
      {defs}
      {t > 4.16 && <Radiance t={t} />}
      <g transform={`translate(600 62) scale(${SCALE}) translate(-92 0)`}>
        <linearGradient id="fn-rise" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1={y - 18} y2={y + 18}>
          <stop stopColor="white" stopOpacity="0" /><stop offset="1" stopColor="white" />
        </linearGradient>
        <mask id="fn-reveal"><rect width="184" height="240" fill="url(#fn-rise)" /></mask>
        <g filter="url(#fn-halo)">
          <g mask="url(#fn-reveal)">
            <g mask="url(#fn-symbol)">
              <rect width="184" height="240" fill="url(#fn-metal)" />
              <rect x={383 * ease(5.2, 6.35, t) - 170} width="86" height="240" fill="url(#fn-sheen)" />
            </g>
          </g>
        </g>
        <ellipse cx="92" cy={y} rx="145" ry="13" fill={light.white} opacity={pulse(4.22, 4.35, 5.12, 5.31, t)} />
      </g>
      <g style={{ mixBlendMode: "screen" }} transform="translate(600 70)">
        <circle r={117 + 88 * tip} fill={light.gold} opacity={.29 * shine + .71 * tip} />
        <ellipse rx={242 + 249 * tip} ry={3 + 6 * tip} fill={light.white} opacity={.45 * shine + .54 * tip} />
        <circle r={47 + 28 * tip} fill={light.gold} opacity={.57 * shine + .43 * tip} />
        <use href="#fn-pin" fill="#ffffef" transform={`scale(${28 * shine + 34 * tip})`} />
      </g>
    </>
  );
}
