import { CONSTELLATION_SLOTS, EDGES, STAR_SCHOOLS } from "../../content/constellation";

// Piccoli gruppi di stelle con luminosità indipendente. La disposizione è
// ripetibile, anche quando il gioco aggiorna i dati durante la proiezione.
function starField(seed: number, count: number) {
  let number = seed;
  const next = () => (number = number * 16807 % 2147483647) / 2147483647;
  return Array.from({ length: count }, () => {
    const x = Math.floor(next() * 1672);
    const y = Math.floor(next() * 570);
    return `M${x} ${y}h${next() > .78 ? 2 : 1}`;
  }).join("");
}

const fields = [starField(76, 254), starField(415, 122), starField(163, 86), starField(63, 38)];
const shine = "M0-6L1-1L5 0L1 1L0 6L-1 1L-5 0L-1-1Z";

export function HarborSky() {
  return (
    <div className="harbor-sky">
      <svg className="harbor-firmament" viewBox="0 0 1672 570" preserveAspectRatio="xMidYMin slice">
        {fields.map((d, i) => <path key={i} d={d} stroke={i % 2 ? "#ffe8bc" : "#b2e3ff"} strokeWidth={1 + i * .38}
          strokeLinecap="round" style={{ animationDelay: `${-i * 2.1}s` }} />)}
        {[[352, 156], [542, 372], [1266, 252], [1096, 88], [1473, 384], [692, 70], [253, 316]].map(([x, y], i) => (
          <path key={x} d={shine} transform={`translate(${x} ${y})`} fill="#fff5ce" style={{ animationDelay: `${-i * 1.4}s` }} />
        ))}
      </svg>
      <i className="harbor-meteor" />
      <i className="harbor-meteor" />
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
