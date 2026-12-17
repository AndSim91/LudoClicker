import { ease, phase } from "../../people/sceneMotion";
import { seededRoll } from "../../tournaments/finalDuel";
import { light } from "./sequence";

const random = seededRoll("fondazione");

// I punti più lontani sono raggruppati in pochi tracciati, ognuno con il
// proprio ritmo. Il cielo non viene rigenerato quando cambia la sede.
const dust = Array.from({ length: 12 }, (_, i) =>
  Array.from({ length: 175 }, () => {
    const x = random() * 1260 - 30;
    const y = i < 6 ? random() * 1460 - 650 : 491 - x * .34 - 54 * Math.sin(x / 118) + (random() + random() - 1) * 133;
    return `M${x.toFixed(1)} ${y.toFixed(1)}h.2`;
  }).join(""));

// Niente bagliori dietro alle scritte o lungo il profilo del simbolo.
const stars = Array.from({ length: 69 }, (_, i) => ({
  x: random() * 1200, y: random() * 780, size: 3 + random() * 4, gold: i % 5 === 0,
})).filter(({ x, y }) => {
  const distance = Math.abs(x - 600);
  return distance > 180 && (distance < 290 || y < 150 || y > 439) && (y < 520 || distance > 439);
});

const defs = (
  <defs>
    {["#ffaf3d", "#419bff", "#fff4c9"].map((color, i) => (
      <radialGradient key={color} id={["fn-gold", "fn-blue", "fn-white"][i]}>
        {[1, .87, .6, .33, .12, .03, 0].map((opacity, j) => (
          <stop key={j} offset={[0, .065, .17, .36, .62, .84, 1][j]} stopColor={color} stopOpacity={opacity} />
        ))}
      </radialGradient>
    ))}
    <linearGradient id="fn-bottom" x2="0" y2="1">
      <stop stopColor="#010518" stopOpacity="0" /><stop offset="1" stopColor="#010611" stopOpacity=".8" />
    </linearGradient>
    <linearGradient id="fn-trail">
      <stop stopColor="#93baff" stopOpacity="0" /><stop offset="1" stopColor="#e3feff" />
    </linearGradient>
    <g id="fn-pin">
      <path d="M0 -1Q.052 -.085 .8 0 Q.06 .055 0 1 Q-.052 .085 -.8 0 Q-.06 -.055 0 -1Z" />
      <circle r=".14" fill="#fffde9" />
    </g>
    <g id="fn-twinkle">
      <circle r="3.5" fill={light.blue} opacity=".42" />
      <use href="#fn-pin" />
    </g>
  </defs>
);

function Meteor({ age, x, y, angle }: { age: number; x: number; y: number; angle: number }) {
  const u = phase(0, .89, age);
  if (!u || u >= 1) return null;
  return (
    <g transform={`translate(${x} ${y}) rotate(${angle}) translate(${280 * u} 0)`} opacity={Math.sin(Math.PI * u) * .74}>
      <path d="M-78 0H0" stroke="url(#fn-trail)" strokeWidth="1.2" />
      <use href="#fn-twinkle" fill="#edfeff" transform="scale(5)" />
    </g>
  );
}

export function Sky({ time, pan }: { time: number; pan: number }) {
  const dy = (pan - 1) * 393;
  return (
    <>
      {defs}
      <rect width="1200" height="750" fill="#030d25" />
      <image href="/assets/foundation-sky.webp" y={dy - 13} width="1200" height="865" />
      <g transform={`translate(${3.4 * Math.sin(time * .4)} ${dy + (time - 3.1) * 1.3})`}
        opacity={.38 + .62 * ease(.95, 2.57, time)} strokeLinecap="round">
        {dust.map((d, i) => (
          <path key={i} d={d} stroke={i % 6 ? "#b4ddff" : "#ffdc9a"} strokeWidth={.56 + i % 3 * .41}
            opacity={.28 + .2 * Math.sin(i * 5 + time * (1 + i % 3))} />
        ))}
        {stars.map(({ x, y, size, gold }, i) => (
          <use key={i} href="#fn-twinkle" transform={`translate(${x} ${y}) scale(${size})`}
            fill={gold ? "#ffdc9a" : "#b4ddff"} opacity={.45 + .34 * Math.sin(i * 14 + time * (1 + i % 3))} />
        ))}
      </g>
      <rect y="370" width="1200" height="380" fill="url(#fn-bottom)" opacity={ease(1.84, 2.85, time)} />
      <Meteor age={time - 2.09} x={1082} y={52} angle={154} />
      <Meteor age={time - 4.9} x={141} y={123} angle={21} />
    </>
  );
}
