import { CONSTELLATION_SLOTS, EDGES, STAR_SCHOOLS } from "../../content/constellation";
import { HarborSkyExtension } from "../harbor/HarborLights";

const shine = "M0-6L1-1L5 0L1 1L0 6L-1 1L-5 0L-1-1Z";

export function HarborSky() {
  return (
    <div className="harbor-sky">
      <HarborSkyExtension className="harbor-firmament" />
      <svg className="harbor-order" viewBox="0 0 184 240">
        <g stroke="#91d6f9" strokeWidth=".85" strokeLinecap="round">
          {EDGES.map(([a, b]) => {
            const [key, x, y] = CONSTELLATION_SLOTS[a];
            const [end, x2, y2] = CONSTELLATION_SLOTS[b];
            return <line key={key + end} x1={x} y1={y} x2={x2} y2={y2} pathLength="1" />;
          })}
        </g>
        {CONSTELLATION_SLOTS.map(([key, x, y], i) => (
          <g key={key} transform={`translate(${x} ${y})`}>
            <g className="harbor-star" style={{ animationDelay: `calc(var(--harbor-start) + ${STAR_SCHOOLS[i] * .38}s)` }}>
              <circle r={i ? 2 : 3.2} fill="#fff6d2" />
              <path d={shine} fill="#ffffec" transform={i ? undefined : "scale(2)"}
                style={{ animationDelay: `${-i * .37}s` }} />
            </g>
          </g>
        ))}
      </svg>
    </div>
  );
}
