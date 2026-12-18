import { GenoaHarbor } from "../../harbor/GenoaHarbor";
import { HARBOR } from "../../harbor/harborGeometry";
import { ease, phase, pulse } from "../../people/sceneMotion";
import { bell, camera, light, points, sparks } from "./sequence";

// La regia mantiene le coordinate originali. Allineiamo il panorama alla
// lampada, così il fascio e la cometa conservano la stessa traiettoria.
const anchor = { x: 1441, y: 466 };
const portScale = 1672 / HARBOR.width;
const port = (
  <g transform={`translate(${anchor.x} ${anchor.y}) scale(${portScale}) translate(${-HARBOR.lamp.x} ${-HARBOR.lamp.y})`}
    mask="url(#fn-port)">
    <GenoaHarbor width={HARBOR.width} height={HARBOR.height} lights={false} />
  </g>
);

function harbor(time: number) {
  const scale = 1355 * (1 + .083 * ease(0, 2.94, time)) / 1672;
  const x = 650 - 1672 * scale * .503 - 33 * ease(0, 1.58, time);
  const y = 375 - 941 * scale * .495 + 777 * camera(time);
  return { x, y, scale };
}

export function Lanterna({ time }: { time: number }) {
  if (time >= 2.56) return null;
  const { x, y, scale } = harbor(time);
  const s = .26 + .11 * Math.cos(time * 3) + .58 * bell((time - .86) / .27);
  const turn = -8 + 31 * ease(.08, 1.34, time) + 8 * ease(1.34, 2, time);
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`} opacity={1 - ease(1.8, 2.56, time)}>
      <defs>
        <linearGradient id="fn-beam">
          <stop stopColor="#ffb341" stopOpacity="0" /><stop offset=".52" stopColor="#fdb44e" stopOpacity=".22" />
          <stop offset="1" stopColor="#fff6ac" stopOpacity=".68" />
        </linearGradient>
        <linearGradient id="fn-horizon" x2="0" y2="1">
          <stop stopColor="white" stopOpacity="0" /><stop offset=".1" stopColor="white" stopOpacity=".9" />
          <stop offset=".25" stopColor="white" />
        </linearGradient>
        <mask id="fn-port"><rect width={HARBOR.width} height={HARBOR.height} fill="url(#fn-horizon)" /></mask>
      </defs>
      {port}
      <g transform={`translate(${anchor.x} ${anchor.y})`}>
        <g transform={`rotate(${turn})`} fill="url(#fn-beam)">
          <path d="M-2 3L-1220 151V-174L0 -2Z" />
          <path opacity=".5" d="M0 0L-1070 24V-41Z" />
        </g>
        <g style={{ mixBlendMode: "screen" }}>
          <circle r={82 + 94 * s} fill={light.gold} />
          <circle r="246" fill={light.gold} opacity={pulse(.49, .86, .92, 1.64, time)} />
          <ellipse rx={100 + 125 * s} ry={3 + 5 * s} fill={light.white} />
          <use href="#fn-pin" transform={`scale(${16 + s * 25})`} fill="#fff9e7" />
        </g>
      </g>
    </g>
  );
}

type Point = { x: number; y: number };
function curve(p: number, a: Point, b: Point, c: Point, d: Point) {
  const q = 1 - p;
  const coordinate = (key: keyof Point) => q ** 3 * a[key] + 3 * q * q * p * b[key] + 3 * q * p * p * c[key] + p ** 3 * d[key];
  return { x: coordinate("x"), y: coordinate("y") };
}

const start = harbor(.82);
const lamp = { x: start.x + anchor.x * start.scale, y: start.y + anchor.y * start.scale };
const bend = { x: 462, y: 191 };
function flight(time: number, pan: number) {
  const p = phase(.82, 2.58, time);
  const point = p < .55
    ? curve(p / .55, lamp, { x: 1048, y: 217 }, { x: 600, y: 309 }, bend)
    : curve((p - .55) / .45, bend, { x: 346, y: 99 }, { x: 441, y: 49 }, points[0]);
  return { x: point.x, y: point.y + 626 * (pan - camera(time)) };
}

export function Comet({ time, pan }: { time: number; pan: number }) {
  if (time < .82 || time > 3.46) return null;
  const { x, y } = flight(Math.min(time, 2.58), pan);
  const tail = flight(Math.max(.82, time - .78), pan);
  const trail = Array.from({ length: 51 }, (_, i) => {
    const u = i / 50;
    return { ...flight(Math.min(2.58, Math.max(.82, time - u * .78)), pan), u };
  });
  return (
    <g style={{ mixBlendMode: "screen" }}>
      <linearGradient id="fn-comet" gradientUnits="userSpaceOnUse" x1={x} y1={y} x2={tail.x} y2={tail.y}>
        <stop stopColor="#fff7b2" /><stop offset=".7" stopColor="#ffab55" stopOpacity=".29" />
        <stop offset="1" stopColor="#eb783a" stopOpacity="0" />
      </linearGradient>
      <g opacity={1 - ease(2.58, 3.21, time)}>
        {[-1, 0, 1].map(side => (
          <polyline key={side} fill="none" stroke="url(#fn-comet)" strokeWidth={side ? 1.36 : 3.3}
            points={trail.map(({ x, y, u }) => {
              const sway = side * Math.sin(Math.PI * u);
              return `${x + sway * 10 * Math.sin(u * 7.9 - time * 3)},${y + sway * 15 * Math.cos(u * 6.4 - time * 3)}`;
            }).join(" ")} />
        ))}
      </g>
      {sparks.map(({ angle, offset, depth, radius }, i) => {
        const f = (time * 1.15 + offset) % 1;
        const age = time - f * .88;
        if (age < .82 || age > 2.58) return null;
        const point = flight(age, pan);
        return <circle key={i} cx={point.x + (7 + 71 * f) * Math.cos(angle) * depth}
          cy={point.y + (3 + 87 * f) * Math.sin(angle) * depth + 39 * f * f}
          opacity={(1 - f) ** 2} r={radius * 1.16} fill={i % 3 ? "#ffdb85" : "#fff7dd"} />;
      })}
      <g transform={`translate(${x} ${y})`} opacity={pulse(.82, 1, 2.58, 2.99, time)}>
        <circle r="86" fill={light.gold} /><circle r="25" fill={light.white} />
        <ellipse rx="98" ry="3" fill={light.white} opacity=".7" />
        <use href="#fn-pin" transform={`scale(${27 + 2 * Math.sin(12 * time)})`} fill="#fffcdd" />
        <circle r="5" fill="#fff" />
      </g>
    </g>
  );
}
