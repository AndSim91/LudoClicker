import type { Arm, AthletePose, Point } from "./athleteShape";
import { LIGHT_LENGTH, STAFF_HAND_OFFSET, type Specialty } from "./athleteEquipment";
export type { Specialty } from "./athleteEquipment";

/** Segni luminosi delle specialità. Identici in palestra, a lezione e in Arena. */
export function SportLight({ kind, x, y, angle, color, extent, off, turns = 0, turning = false, twoHands = false }: {
  kind: Specialty;
  x: number;
  y: number;
  angle: number;
  color: string;
  extent?: number;
  off?: boolean;
  turns?: number;
  turning?: boolean;
  twoHands?: boolean;
}) {
  const staff = kind === "staff";
  const length = extent ?? LIGHT_LENGTH[kind];
  const gap = staff ? 8 : 4.5;
  const glow = (end: number) => (
    <g className="sport-glow" strokeLinecap="round" fill="none" style={{ transformOrigin: `0 ${-gap}px` }}>
      <path d={`M0 ${-gap}V${-end}`} stroke={color} opacity=".23" strokeWidth="7.5" />
      <path d={`M0 ${-gap}V${-end}`} stroke={color} strokeWidth="3.7" />
      <path d={`M0 ${-gap}V${-end}`} stroke="#fffde9" strokeWidth="1.55" />
    </g>
  );
  return (
    <g className={`sport-light is-${kind}`} transform={`translate(${x} ${y}) rotate(${angle})`}>
      <g className={staff ? "staff-ends" : undefined} data-turning={turning || undefined}
        style={staff ? { transform: `rotate(${turns * 180}deg)` } : undefined}>
        {!off && glow(length)}
        {staff && !off && <g transform="rotate(180)">{glow(length)}</g>}
        <rect x="-1.85" y={-gap} width="3.7" height={gap * 2} rx="1.2" fill="#222734" stroke="#98b3c2" strokeWidth=".55" />
        <path d={`M-1.6 ${1 - gap}h3.2 M-1.6 ${gap - 1}h3.2`} stroke={off ? "#788190" : color} strokeWidth="1.35" />
        {staff && <path d="M-1.6 -5h3.2" stroke="#edf9ff" strokeWidth=".85" />}
        {staff && twoHands ? (
          <g data-staff-hands="2" fill="#021e33" stroke="var(--kit-light, #8198a8)" strokeWidth=".55">
            <circle className="athlete-hand" cy={-STAFF_HAND_OFFSET} r="2.7" />
            <circle className="athlete-hand" cy={STAFF_HAND_OFFSET} r="2.7" />
          </g>
        ) : <circle r="2.55" fill="#021e33" stroke="#8ba9b9" strokeWidth=".55" />}
      </g>
    </g>
  );
}

/** La posa determina anche l'orientamento della grafica durante le transizioni. */
export function SpecialtyLight({ kind, shape, color, scripted, finale, turns, turning }: {
  kind: Specialty;
  shape: Pick<AthletePose, "arms" | "blade" | "off" | "staffCenter">;
  color: string;
  scripted?: boolean;
  finale?: boolean;
  turns?: number;
  turning?: boolean;
}) {
  const [bx, by, tx, ty] = shape.blade;
  const start: Point = [bx, by];
  const [x, y] = finale ? start : shape.staffCenter ?? shape.arms[0][2] ?? start;
  const angle = Math.atan2(tx - x, y - ty) * 180 / Math.PI;
  const span = Math.hypot(tx - x, ty - y);
  const extent = scripted ? span : Math.min(span, LIGHT_LENGTH[kind]);
  // Nelle esultanze cambia la mano che il motore associa al primo colore.
  const wrist = (arm: Arm) => arm[2] ?? arm[1];
  const distance = ([hx, hy]: Point) => Math.hypot(hx - x, hy - y);
  const [first, second] = shape.arms;
  const other = kind === "dual" && second &&
    (distance(wrist(first)) > distance(wrist(second)) ? wrist(first) : wrist(second));
  return (
    <>
      <SportLight {...{ kind, x, y, color, angle, extent, turns, turning }} off={shape.off} twoHands={!!shape.staffCenter} />
      {other && <SportLight kind="dual" x={other[0]} y={other[1]} angle={-30} color={color} off={shape.off} />}
    </>
  );
}
