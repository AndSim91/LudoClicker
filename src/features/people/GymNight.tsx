// Due inquadrature della stessa illustrazione del porto. La prima conserva
// luna e nuvole, la seconda porta il molo appena sotto il bordo degli spalti.
const harbor = "/assets/porto-genova.webp";
const stars = Array.from({ length: 87 }, (_, i) =>
  `M${(i * 181) % 1070 - 215} ${-147 + (i * 83) % 86}h${i % 5 === 0 ? 1 : .25}`).join("");

const bursts = [
  [72, -111, 21, "#ffb953", -1.1],
  [444, -117, 18, "#78edff", -3.4],
  [185, -111, 23, "#ffa1c3", -5.7],
  [636, -98, 14, "#ffe493", -7.3],
] as const;

function Fireworks() {
  return (
    <>
      <defs>
        <g id="gym-burst-rays" strokeLinecap="round" fill="none">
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
      {bursts.map(([x, y, radius, color, delay]) => (
        <g key={x} transform={`translate(${x} ${y}) scale(${radius / 42})`} color={color}>
          <g className="gym-firework" style={{ animationDelay: `${delay}s` }}>
            <circle r="45" fill="url(#gym-spark-halo)" opacity=".34" />
            <use href="#gym-burst-rays" />
            <use href="#gym-burst-rays" transform="rotate(6) scale(.5)" opacity=".82" />
          </g>
        </g>
      ))}
    </>
  );
}

function OndeSignal() {
  return (
    <g transform="translate(320 -52)">
      <g className="gym-signal">
        <path d="M-3 0L-23 -58H23L3 0Z" fill="url(#gym-signal-rays)" />
        <path d="M-1 0L-14 -58H12L1 0Z" fill="url(#gym-signal-rays)" opacity=".46" />
        <g transform="translate(0 -58)">
          <g className="gym-projection">
            <ellipse rx="55" ry="40" fill="url(#gym-aurora)" />
            <circle r="23" fill="#18618c" fillOpacity=".87" stroke="#baf5ff" strokeOpacity=".53" />
            <image href="/assets/orders/onde.webp" x="-14" y="-18" width="28" height="36" preserveAspectRatio="xMidYMid meet" />
          </g>
        </g>
      </g>
      <ellipse rx="24" ry="14" fill="url(#gym-aurora)" />
    </g>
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
        <mask id="gym-shore" maskUnits="userSpaceOnUse" x="65" y="-147" width="560" height="94">
          <rect x="65" y="-147" width="560" height="94" fill="url(#gym-sky-edge)" />
          <rect x="65" y="-147" width="560" height="35" fill="url(#gym-sky-top)" />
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
      <image href={harbor} x="-185" y="-166" width="1064" height="598.5" mask="url(#gym-clouds)" />
      <image href={harbor} x="65" y="-273" width="560" height="315" mask="url(#gym-shore)" />
      <path d={stars} stroke="#b7e7ff" strokeLinecap="round" opacity=".8" />
      <g className="gym-lanterna" transform="translate(547.4 -116.6)">
        <path className="gym-lantern-beam" d="M0 -1.5L143 -18V16L0 1.5Z" fill="url(#gym-beacon)" />
        <circle r="16" fill="url(#gym-spark-halo)" />
        <circle r="1.8" fill="#fff5c5" />
      </g>
      <Fireworks />
      <OndeSignal />
    </g>
  );
}
