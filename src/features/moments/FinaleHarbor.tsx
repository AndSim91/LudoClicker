import { useId, type ReactNode } from "react";

// Le coordinate seguono la Lanterna e i riflessi del porto nell'illustrazione.
const lightColumns = [278, 316, 405, 463, 528, 668, 705, 826, 1008, 1114, 1214, 1295, 1376, 1428, 1520];
const bursts = [
  [204, 322, 1, "#67dfff"], [1296, 158, 3.8, "#ffcb68"], [391, 192, 7.5, "#ffcf77"],
  [1535, 340, 9.5, "#63d9ff"],
] as const;

function Firework({ x, y, delay, color }: { x: number; y: number; delay: number; color: string }) {
  return (
    <g transform={`translate(${x} ${y})`} stroke={color} fill={color}>
      <g className="ending-burst" style={{ animationDelay: `${delay}s` }}>
        {Array.from({ length: 20 }, (_, i) => (
          <path key={i} transform={`rotate(${i * 18}) scale(${i % 2 ? .72 : 1})`}
            d="M0-29V-57M0-64V-70M0-76V-79" strokeWidth="3" />
        ))}
        <circle r="5" fill="#fff5c9" />
      </g>
    </g>
  );
}

export function FinaleHarbor({ water, children }: { water?: ReactNode; children?: ReactNode }) {
  const beamId = useId();
  return (
    <svg className="ending-harbor" viewBox="0 0 1672 941" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <defs>
        <linearGradient id={beamId}>
          <stop stopColor="#ffe7a4" stopOpacity="0" /><stop offset="1" stopColor="#fff0b8" stopOpacity=".46" />
        </linearGradient>
      </defs>
      <image href="/assets/porto-genova.webp" width="1672" height="941" />
      <g transform="translate(1441 466)">
        <path className="ending-beam" fill={`url(#${beamId})`} d="M-470-93L0-4V4L-470 32Z" />
        <circle className="ending-lamp" r="10" fill="#ffefae" />
      </g>
      <g className="ending-fireworks">
        {bursts.map(([x, y, delay, color]) => <Firework key={x} x={x} y={y} delay={delay} color={color} />)}
      </g>
      {water}
      {lightColumns.map((x, i) => (
        <path key={x} transform={`translate(${x} ${765 + i % 4 * 13})`} stroke={i % 3 ? "#ffe39b" : "#79f2ff"}
          strokeWidth="3" className="ending-ripple" style={{ animationDelay: `${i * -.37}s` }}
          d="M-12 0h19M-3 8h19M-15 17h23M-3 31h9M-21 50h20M4 54h13" />
      ))}
      {children}
    </svg>
  );
}
