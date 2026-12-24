import { TAPE_RADIUS } from "./gymHall";

const TAPE_RADIUS_Y = 13;
const TAPE_WIDTH_Y = 2.1;

// Short lengths of masking tape meet just past the corners. The tape is
// foreshortened towards the back of the circle, leaving the wood visible.
const lengths = Array.from({ length: 28 }, (_, i) => {
  const turn = Math.PI * 2 / 28;
  const point = (angle: number, side: number) => {
    const x = (TAPE_RADIUS + side * 1.9) * Math.cos(angle);
    const y = (TAPE_RADIUS_Y + side * TAPE_WIDTH_Y / 2) * Math.sin(angle);
    return `${x.toFixed(2)},${y.toFixed(2)}`;
  };
  const a = i * turn;
  const b = (i + 1.07) * turn;
  return `M${point(a, -1)}L${point(a, 1)} ${point(b, 1)} ${point(b, -1)}Z`;
});

export function GymTapeRing({ cx, black = false }: { cx: number; black?: boolean }) {
  const shades = black ? ["#14151a", "#080e17", "#1a1b20"] : ["#fff0c6", "#f5e1b4", "#fff4d8"];
  return (
    <g className="gym-arena gym-tape-ring" data-tape={black ? "black" : "paper"} transform={`translate(${cx} 154)`}>
      {/* Su mobile il riempimento dei 28 segmenti sovrapposti può oscurare l'intero riquadro. */}
      <ellipse cy=".7" rx={TAPE_RADIUS} ry={TAPE_RADIUS_Y} fill="none"
        stroke="#1b1005" strokeWidth={TAPE_WIDTH_Y} strokeOpacity=".58" />
      {lengths.map((d, i) => (
        <path key={i} d={d} fill={shades[i % 3]} opacity=".91"
          stroke={black ? "#13151d" : "#e0c596"} strokeWidth=".32" />
      ))}
    </g>
  );
}
