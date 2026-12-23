import { useId, useMemo } from "react";
import { HARBOR, type WindowBounds } from "./harborGeometry";

const beams = "M0 -6L-714 -55V124L0 6Z";
const flare = "M0 -12Q1 -1 9 0Q1 1 0 12Q-1 1 -9 0Q-1 -1 0 -12Z";
const skyHeight = 386;
const stars = Array.from({ length: 6 }, (_, band) =>
  Array.from({ length: 29 }, (_, j) => {
    const n = 29 * band + j;
    const x = (n * 273.21) % HARBOR.width, y = (n * n * 79.51) % skyHeight;
    return {
      x: Math.round(x), y: Math.round(y),
      path: x > 1180 && x < 1285 && y > 148 ? "" : `M${Math.round(x)} ${Math.round(y)}h${j % 7 ? 1 : 2}`,
    };
  }),
);
const fullSky = stars.map(band => band.map(star => star.path).join(""));

// Ogni fascia pulsa con il proprio ritardo. Ritagliamo il tracciato prima
// di animarlo, mantenendo un margine per lunghezza e spessore dei tratti.
function skyBands({ left, top = 0, bottom }: WindowBounds) {
  return stars.map(band => band.map(({ x, y, path }) =>
    x + 3 >= left && y + 1 >= top && y - 1 <= bottom ? path : "",
  ).join(""));
}

function Glow({ id }: { id: string }) {
  return (
    <radialGradient id={id}>
      <stop stopColor="#fff6bb" /><stop offset=".38" stopColor="#ffba52" stopOpacity=".36" />
      <stop offset="1" stopColor="#ffb346" stopOpacity="0" />
    </radialGradient>
  );
}

export function HarborStars({ bounds }: { bounds?: WindowBounds }) {
  const glow = useId();
  const { left = 0, top = 0, bottom = HARBOR.height } = bounds ?? {};
  const bands = useMemo(() => bounds ? skyBands(bounds) : fullSky, [bounds]);
  return (
    <>
      <defs><Glow id={glow} /></defs>
      {bands.map((d, i) => d && <path key={i} className="genoa-stars" style={{ animationDelay: `${-.63 * i}s` }}
        d={d} stroke={i % 3 ? "#aadfff" : "#ffd795"} strokeWidth={i % 2 ? 1.65 : 1} />)}
      {/* Scartiamo solo gli aloni interamente fuori dal vetro. L'indice conserva la fase del luccichio. */}
      {[[80, 259], [209, 157], [342, 352], [440, 129], [715, 57], [925, 112], [1074, 347], [1335, 65]].map(([x, y], i) => x + 23 >= left && y + 23 >= top && y - 23 <= bottom && (
        <g key={x} className="genoa-stars" transform={`translate(${x} ${y}) scale(.46)`} style={{ animationDelay: `${-.83 * i}s` }}>
          <circle r="23" fill={`url(#${glow})`} opacity=".55" /><path d={flare} fill="#fff5c8" />
        </g>
      ))}
      {["#63e6ff", "#ffcb79"].map((color, i) => (
        <g key={color} transform={`translate(${1150 + i * 72} ${-8 + i * 12})`}>
          <g className="genoa-meteor" style={{ animationDelay: `${.55 + i * .31}s` }} fill={color}>
            <path d="M0 -2L174 -67L0 2Z" opacity=".37" /><path d={flare} transform="scale(.6)" />
          </g>
        </g>
      ))}
    </>
  );
}

/** Prolunga il cielo sopra il panorama quando la scena è più alta del porto. */
export function HarborSkyExtension({ className }: { className: string }) {
  return (
    <svg className={`genoa-harbor ${className}`} data-animated="true" aria-hidden="true"
      viewBox={`0 0 ${HARBOR.width} ${skyHeight}`} preserveAspectRatio="xMidYMin slice">
      <HarborStars />
    </svg>
  );
}

export function HarborLights({ bounds }: { bounds?: WindowBounds }) {
  const beam = useId(), glow = useId();
  return (
    <>
      <HarborStars bounds={bounds} />
      <defs>
        <linearGradient id={beam}>
          <stop stopColor="#b5ecff" stopOpacity="0" /><stop offset=".65" stopColor="#fff4cc" stopOpacity=".23" />
          <stop offset="1" stopColor="#fff3cd" stopOpacity=".72" />
        </linearGradient>
        <Glow id={glow} />
      </defs>
      <g transform={`translate(${HARBOR.lamp.x} ${HARBOR.lamp.y})`}>
        <g className="genoa-beam" fill={`url(#${beam})`}>
          <path d={beams} /><path d={beams} transform="scale(1 .52)" opacity=".37" />
        </g>
        <circle r="49" fill={`url(#${glow})`} />
        <ellipse rx="115" ry="3" fill={`url(#${glow})`} />
        <g className="genoa-flash">
          <circle r="158" fill={`url(#${glow})`} opacity=".55" />
          <ellipse rx="354" ry="11" fill={`url(#${glow})`} />
          <path d={flare} transform="scale(2.6)" fill="#fffddd" />
        </g>
      </g>
    </>
  );
}
