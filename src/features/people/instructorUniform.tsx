import { memo } from "react";
import { ATHLETE_INK } from "./athleteShape";

const KIMONO = "#211f25";
const SEAM = "#0c0c11";
const EDGE = "#47505a";
const BELT = "#845c35";
const WHITE = "#eef3f6";

/** The LudoSport logo (split blade, two side points, the arch), `h` tall, centred on (x, y). */
export const LudoLogo = memo(function LudoLogo({ x, y, h, angle = 0, color = WHITE }: { x: number; y: number; h: number; angle?: number; color?: string }) {
  return (
    <g fill={color} stroke={color} strokeWidth={8} strokeLinejoin="round" transform={`translate(${x} ${y}) rotate(${angle}) scale(${h / 300}) translate(-60 -150)`}>
      <path d="M59 6 C55 50 51.5 105 51.5 154 L59 154 Z" />
      <path d="M61 6 C65 50 69.5 105 69.5 154 L61 154 Z" />
      <path d="M52 152 L69.5 152 L64.5 238 L56.5 238 Z" />
      <path d="M40 164 C43 200 43 226 38.5 240 C34 252 28 260 22 265 C16 267 11 261 10 252 C23 236 34 210 40 164 Z" />
      <path d="M80 164 C77 200 77 226 81.5 240 C86 252 92 260 98 265 C104 267 109 261 110 252 C97 236 86 210 80 164 Z" />
      <path d="M27 288 C27 262 43 246 60 246 C77 246 93 262 93 288 L89 288 C88 270 76 258 60 258 C44 258 32 270 31 288 Z" />
    </g>
  );
});

/** The instructor's braid (concept T1, 13/10): short, the belt's brown, half width. */
function Braid() {
  return (
    <g transform="translate(6.8 121)" fill="none" stroke={BELT} strokeWidth={1} strokeLinecap="round" strokeLinejoin="round">
      <path d="M-.7 0 L0 1.6 .7 0 M-.7 2 L0 3.6 .7 2 M-.7 4 L0 5.6 .7 4 M-.7 6 L0 7.6 .7 6" />
    </g>
  );
}

/** Both steps use the same wide cuffs, soles and embroidered front leg. */
export const Trousers = memo(function Trousers({ x, f = 1, closed = false, stance = 8 }: { x: number; f?: 1 | -1; closed?: boolean; stance?: number }) {
  const front = closed ? -3 : -stance;
  const back = closed ? 3 : stance + 1;
  return (
    <g transform={`translate(${x} 0) scale(${f} 1)`} strokeLinejoin="round">
      <rect x={front - 4.4} y={148} width={7.8} height={3} rx={1.2} fill={WHITE} />
      <rect x={back - 3.4} y={148} width={7.8} height={3} rx={1.2} fill={WHITE} />
      <path d={`M0 128 H7 L${back + 4} 149 H${back - 4} L-1 135Z`} fill="#17161c" stroke={SEAM} strokeWidth={0.6} />
      <path d={`M-7 128 H1 V135 L${front + 4} 149 H${front - 4}Z`} fill={KIMONO} stroke={SEAM} strokeWidth={0.6} />
      <path d={`M${front - 3.5} 147.6 h7 M${back - 3.5} 147.6 h7`} stroke="#948d92" strokeDasharray="1 1" strokeWidth={0.6} />
      <LudoLogo x={front + (closed ? 0 : 1.5)} y={143} h={8} angle={closed ? 0 : 13} />
    </g>
  );
});

/** Mirror the whole outfit on the return walk, including the wrap and the belt knot. */
export function Uniform({ x, f, color, pupil = false, freeArm = !pupil }: { x: number; f: 1 | -1; color: string; pupil?: boolean; freeArm?: boolean }) {
  return (
    <g transform={`translate(${x} 0) scale(${f} 1)`} strokeLinejoin="round">
      {freeArm && <Sleeve x={0} hand={[-16, 125]} back />}
      <path d="M-9 127 H9 L10.2 133 L5 135.2 H-5 L-10.2 133Z" fill={color} stroke={SEAM} strokeWidth={0.6} />
      <path d="M-8.5 104 Q-8 102 -4 102 H4 Q8 102 8.5 104 L7.8 119 L9.8 129 H-9.8 L-7.8 119Z" fill={KIMONO} stroke={EDGE} strokeWidth={0.6} />
      <path d="M-5.6 122 H5.6 L5.9 136.5 H-5.9Z" fill={KIMONO} stroke={SEAM} strokeWidth={0.8} />
      {/* Crossed lapels continue diagonally to the waist. */}
      <path d="M-5.8 102.2 H5.8 L0 111.2Z" fill={color} />
      <path d="M-3.8 102 H3.8 L0 105.5Z" fill={ATHLETE_INK} />
      <path d="M-5.8 102.2 L0 111.2 M5.8 102.2 L0 111.2 -8 118.6 M3.8 102.2 L-1.9 108.3" stroke={SEAM} strokeWidth={0.7} fill="none" />
      <path d="M-7.8 116.9 L-1 110.6" stroke={EDGE} strokeWidth={0.6} />
      <rect x={-8.5} y={118.5} width={17} height={3.5} rx={0.5} fill={BELT} stroke={SEAM} strokeWidth={0.6} />
      <path d="M-1 119 V121.6" stroke="#e8dcc5" strokeWidth={1.1} />
      {!pupil && <Braid />}
      <path d="M2.3 118 H5.5 L5.2 131 Q4 133 2.8 131Z" fill={BELT} stroke="#54381f" strokeWidth={0.6} />
    </g>
  );
}

/** Draw along the arm's local y-axis, with a flared cuff just past the elbow. */
export function Sleeve({ x, hand, back = false }: { x: number; hand: [number, number]; back?: boolean }) {
  const sx = x + (hand[0] < x ? -6 : 6);
  const sy = 106;
  const dx = hand[0] - sx;
  const dy = hand[1] - sy;
  const length = Math.hypot(dx, dy);
  const angle = Math.atan2(-dx, dy) * 180 / Math.PI;
  const cuff = length * 0.64;
  return (
    <g transform={`translate(${sx} ${sy}) rotate(${angle})`}>
      <path d={`M0 0 V${length}`} stroke={ATHLETE_INK} strokeWidth={4.5} />
      <path d={`M-3.6 0 Q-3.6 -3.4 0 -3.4 T3.6 0 L4.6 ${cuff} H-4.6Z`} fill={KIMONO} stroke={EDGE} strokeWidth={0.6} strokeLinejoin="round" />
      {!back && <LudoLogo x={0} y={cuff / 2} h={6.8} />}
      <circle cy={length} r={2.8} fill={SEAM} />
    </g>
  );
}
