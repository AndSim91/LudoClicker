import { createContext, memo, useContext, useId, type ReactNode } from "react";
import type { HiltId } from "../../content/hilts";
import { SatinHilt } from "./hilts/SatinHilt";
import { BLACK_BLADE, RAINBOW_BLADE, RAINBOW_STOPS } from "../../content/athleteLooks";
import type { Arm, AthletePose, Point } from "./athleteShape";
import { HILT_FRONT, HILT_REAR, LIGHT_LENGTH, LIGHT_WIDTH, LONG_HAND_OFFSET, STAFF_HAND_OFFSET, WHITE_BLADE, type SceneWeapon } from "./athleteEquipment";
export type { Specialty } from "./athleteEquipment";

const BladeWidthFactor = createContext(1);

/** Compensa la prospettiva del singolo atleta. Lo zoom dell'intera scena
 * resta invariato, così come elsa, presa e distanza dalla punta. */
export function BladeScale({ scale, reference = 1, children }: {
  scale: number;
  reference?: number;
  children: ReactNode;
}) {
  return <BladeWidthFactor.Provider value={reference / scale}>{children}</BladeWidthFactor.Provider>;
}

/** Una sola sezione luminosa anche per le due estremità del bastone. */
function Glow({ start, end, color }: { start: number; end: number; color: string }) {
  const factor = useContext(BladeWidthFactor);
  const gradient = useId();
  const d = `M0 ${-start}V${-end}`;
  const white = color === WHITE_BLADE;
  const black = color === BLACK_BLADE;
  const rainbow = color === RAINBOW_BLADE;
  const spectrum = `url(#${gradient})`;
  const soft = white || black || rainbow;
  const halo = rainbow ? spectrum : black ? "#fff" : `var(--blade-halo, ${color})`;
  const edge = black || rainbow ? "#fff" : white ? "#a5b9cd" : color;
  const core = rainbow ? spectrum : black ? BLACK_BLADE : white ? "#fff" : "var(--blade-core, #fffde9)";
  return (
    <g className="sport-glow" strokeLinecap="round" fill="none" style={{ transformOrigin: `0 ${-start}px` }}>
      <path d={d} stroke={halo} opacity={soft ? .52 : .23} strokeWidth={LIGHT_WIDTH.halo * factor}
        style={soft ? { filter: `blur(${1.85 * factor}px)` } : undefined} />
      <path d={d} stroke={edge} strokeWidth={LIGHT_WIDTH.color * factor} />
      <path d={d} stroke={core} strokeWidth={(rainbow ? LIGHT_WIDTH.rainbowCore : LIGHT_WIDTH.core) * factor} />
      {rainbow && (
        <defs>
          <linearGradient id={gradient} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1={-start} y2={-end}>
            {RAINBOW_STOPS.map((stop, i) => <stop key={stop} offset={i / (RAINBOW_STOPS.length - 1)} stopColor={stop} />)}
          </linearGradient>
        </defs>
      )}
    </g>
  );
}

interface LightProps {
  kind: SceneWeapon;
  hilt?: HiltId;
  color: string;
  off?: boolean;
  held?: boolean;
  twoHands?: boolean;
  turns?: number;
  turning?: boolean;
  gripBands?: boolean;
}

function StandardHilt({ kind, color, off, twoHands, gripBands }: LightProps) {
  const front = HILT_FRONT[kind];
  const rear = HILT_REAR[kind];
  const staff = kind === "staff";
  return (
    <>
      <rect x="-1.85" y={-front} width="3.7" height={front + rear} rx="1.2" fill="#222734" stroke="#98b3c2" strokeWidth=".55" />
      <path d={`M-1.6 ${1 - front}h3.2 M-1.6 ${rear - 1}h3.2`} stroke={off ? "#788190" : color} strokeWidth="1.35" />
      {staff && <path d="M-1.6 -5h3.2" stroke="#edf9ff" strokeWidth=".85" />}
      {kind === "long" && <rect x="-2.35" y={-front - .3} width="4.7" height="1" rx=".45" fill="#d2e0e6" />}
      {gripBands && kind === "long" && !twoHands && (
        <path d="M-1.32 3.54l2.64 -.18M-1.32 4.64l2.64 -.18M-1.32 5.74l2.64 -.18M-1.32 6.84l2.64 -.18"
          fill="none" stroke="#667887" strokeWidth=".38" />
      )}
    </>
  );
}

export function Hilt({ hilt, kind, held, twoHands, ...rest }: LightProps) {
  return (
    <g className="sport-hilt" data-hilt={hilt}>
      {hilt ? <SatinHilt kind={kind} hilt={hilt} /> : <StandardHilt kind={kind} twoHands={twoHands} {...rest} />}
      {held && (kind === "staff" && twoHands ? (
        <g data-staff-hands="2" fill="#021e33" stroke="var(--kit-light, #8198a8)" strokeWidth=".55">
          <circle className="athlete-hand" cy={-STAFF_HAND_OFFSET} r="2.7" />
          <circle className="athlete-hand" cy={STAFF_HAND_OFFSET} r="2.7" />
        </g>
      ) : (
        <g fill="#021e33" stroke="#8ba9b9" strokeWidth=".55">
          {kind === "long" && twoHands && <circle className="hilt-support" cy={LONG_HAND_OFFSET} r="2.55" />}
          <circle r="2.55" />
        </g>
      ))}
    </g>
  );
}

// Lo spostamento del polso aggiorna solo il gruppo esterno. Glow continua
// a seguire la prospettiva della scena tramite BladeWidthFactor.
const LightAssembly = memo(function LightAssembly({
  kind, hilt, color, extent, off, turns = 0, turning, twoHands, held = true, gripBands,
}: LightProps & { extent?: number }) {
  const staff = kind === "staff";
  const glow = !off && <Glow start={HILT_FRONT[kind]} end={extent ?? LIGHT_LENGTH[kind]} color={color} />;
  return (
    <g className={staff ? "staff-ends" : undefined} data-turning={turning || undefined}
      style={staff ? { transform: `rotate(${turns * 180}deg)` } : undefined}>
      {glow}
      {staff && !off && <g transform="rotate(180)">{glow}</g>}
      <Hilt {...{ kind, hilt, color, off, held, twoHands, gripBands }} />
    </g>
  );
});

/** Perno sulla mano anteriore o al centro del bastone. */
export function SportLight({ x, y, angle, ...light }: LightProps & {
  x: number; y: number; angle: number; extent?: number;
}) {
  return (
    <g className={`sport-light is-${light.kind}`} transform={`translate(${x} ${y}) rotate(${angle})`} color={light.color}>
      <LightAssembly {...light} />
    </g>
  );
}

/** Solo le proiezioni disegnate fotogramma per fotogramma fissano anche la punta. */
export function DirectedLight({ line, projected, ...props }: LightProps & { line: AthletePose["blade"]; projected?: boolean }) {
  const [x, y, tx, ty] = line;
  const angle = Math.atan2(tx - x, y - ty) * 180 / Math.PI;
  const extent = projected ? Math.hypot(tx - x, ty - y) : undefined;
  return <SportLight {...props} x={x} y={y} angle={angle} extent={extent} />;
}

/** Nelle esultanze cambia la mano che il motore associa al primo colore. */
export function AthleteLight({ shape, ...props }: LightProps & {
  shape: Pick<AthletePose, "arms" | "blade" | "off" | "joined">;
  projected?: boolean;
}) {
  const [x, y] = shape.blade;
  const wrist = (arm: Arm) => arm[2] ?? arm[1];
  const distance = ([hx, hy]: Point) => Math.hypot(hx - x, hy - y);
  const [first, second] = shape.arms;
  const other = props.kind === "dual" && second &&
    (distance(wrist(first)) > distance(wrist(second)) ? wrist(first) : wrist(second));
  return (
    <>
      <DirectedLight {...props} line={shape.blade} off={shape.off} twoHands={shape.joined} />
      {other && <SportLight kind="dual" x={other[0]} y={other[1]} angle={other[0] < x ? -30 : 30} color={props.color} off={shape.off} />}
    </>
  );
}
