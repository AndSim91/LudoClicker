const constellations = [
  [[-10, 63], [53, 86], [67, 55], [108, 34], [167, 47]],
  [[222, 14], [276, 37], [303, 78], [364, 54], [410, 69], [459, 21]],
  [[569, 45], [624, 24], [659, 63], [646, 105], [697, 122], [731, 78]],
  [[2, 134], [51, 142], [82, 177], [135, 174]],
];

export function Starlight({ points }: { points: number[][] }) {
  return (
    <g stroke="none">
      {points.map(([x, y], i) => (
        <use key={i} href="#clash-star" transform={`translate(${x} ${y}) scale(${i % 3 ? .55 : 1})`} />
      ))}
    </g>
  );
}

export function ChroniclesSky() {
  return (
    <>
      <defs>
        <radialGradient id="clash-halo">
          <stop stopColor="white" /><stop offset=".18" stopColor="#ffe4a3" stopOpacity=".82" />
          <stop offset="1" stopColor="#ffba6f" stopOpacity="0" />
        </radialGradient>
        <g id="clash-star">
          <circle r="14" fill="url(#clash-halo)" opacity=".7" />
          <path fill="#fffce1" d="M0-12 1.75-2 9 0 1.75 2 0 12-1.75 2-9 0-1.75-2Z" />
        </g>
        {Object.entries({ paper: "#66edff", rock: "#c4a0ff", scissors: "#ffa646" }).map(([id, color]) => (
          <radialGradient key={id} id={`clash-${id}`}>
            <stop stopColor={color} stopOpacity=".6" />
            <stop offset=".46" stopColor={color} stopOpacity=".25" />
            <stop offset="1" stopColor={color} stopOpacity="0" />
          </radialGradient>
        ))}
      </defs>
      <g className="clash-twinkle">
        {constellations.map((stars, index) => (
          <g key={index}>
            <polyline points={stars.join(" ")} fill="none" stroke="#bfdfff" strokeWidth=".7" opacity=".65" />
            <Starlight points={stars} />
          </g>
        ))}
      </g>
      <g transform="translate(360 233)">
        <g className="clash-dawn" fill="url(#clash-halo)">
          <ellipse rx="174" ry="48" />
          <ellipse rx="22" ry="149" />
          <ellipse rx="87" ry="3" />
        </g>
      </g>
    </>
  );
}
