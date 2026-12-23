import { memo, type ReactNode } from "react";
import { defaultSceneHair } from "../../content/athleteLooks";
import { ATHLETE_INK, type Arm, type FigurePose, type Point } from "./athleteShape";
import { subtunicColor, type AthleteUniform } from "./athleteUniform";
import type { FighterBody } from "./fighterBodies";
import { LudoLogo, Trousers, Uniform } from "./instructorUniform";
import { dualTransforms } from "./dualLesson";
import { SportLight } from "./AthleteLights";
import { AthleteHair, AthleteHead } from "./AthleteHair";
import type { AthleteProfile } from "./athleteMotion";
import { WalkingTrousers, type Footwork } from "./WalkingTrousers";

export { AthleteHead };

const SHIRT = "#211f25";
const SEAM = "#11131d";
const EDGE = "var(--kit-edge, #596372)";

/** La maglietta e la giacca hanno lo stesso punto di appoggio delle spalle dell'omino. */
export const AthleteTop = memo(function AthleteTop({ x, uniform, facing, freeArm = false, twinColor, hilt }: {
  x: number;
  uniform: AthleteUniform;
  facing: 1 | -1;
  freeArm?: boolean;
  twinColor?: string;
  hilt?: AthleteProfile["hilt"];
}) {
  const color = subtunicColor(uniform);
  return (
    <g transform={`translate(${x} 0) scale(${facing} 1)`} data-uniform={uniform === "novice" || uniform === "initiate" ? uniform : "academic"}>
      {freeArm && (
        <g className={twinColor ? "athlete-twin-arm" : "athlete-free-arm"}>
          <AthleteArm arm={[[-5.5, 107], [-11, 115], [-12, 124]]} uniform={uniform} back />
          {twinColor && <SportLight kind="dual" x={-12} y={124} angle={-39} color={twinColor} hilt={hilt} />}
        </g>
      )}
      {color === undefined ? (
        <g strokeLinejoin="round">
          <path d="M-7 106 Q-7 103 -3.4 103 L0 106.8 3.4 103 Q7 103 7 106 L6 118 7.6 129 H-7.6 L-6 118Z"
            stroke={EDGE} strokeWidth=".65" fill={SHIRT} />
          <path d="M-4 103L0 108L4 103 M-7 127H7" stroke={SEAM} strokeWidth=".95" fill="none" />
          <path d="M-5 119L-1 116L-4 121M6 124L2 122L6 126" fill="#34313b" />
        </g>
      ) : (
        <g transform="scale(.84 1)">
          <Uniform x={0} f={1} color={color} pupil />
        </g>
      )}
    </g>
  );
});

function samePoint(a?: Point, b?: Point) {
  return a === b || (a?.[0] === b?.[0] && a?.[1] === b?.[1]);
}

/** I fotogrammi possono ricreare le coordinate anche per il braccio fermo. */
export const AthleteArm = memo(function AthleteArm({ arm, uniform, back = false, joined = false, part = "whole", staffCenter }: {
  arm: Arm;
  uniform: AthleteUniform;
  back?: boolean;
  joined?: boolean;
  part?: "whole" | "upper" | "lower";
  staffCenter?: Point;
}) {
  const [[sx, sy], [ex, ey], end] = arm;
  const long = uniform !== "novice";
  const length = Math.hypot(ex - sx, ey - sy);
  const angle = Math.atan2(sx - ex, ey - sy) * 180 / Math.PI;
  const cuff = Math.min(long ? 9.5 : 5, length * (end ? .89 : .58));
  const width = long ? 4 : 3.25;
  // Sul bastone le mani ruotano con la luce. Il tratto del polso termina sotto le dita.
  const [wx, wy] = end ?? arm[1];
  const hx = staffCenter ? (wx + staffCenter[0]) / 2 : wx;
  const hy = staffCenter ? (wy + staffCenter[1]) / 2 : wy;
  const upper = `M${sx} ${sy} L${ex} ${ey}`;
  const lower = `M${ex} ${ey} L${hx} ${hy}`;
  const path = !end || part === "upper" ? upper : part === "lower" ? lower
    : `M${sx} ${sy} L${ex + (sx - ex) * .28} ${ey + (sy - ey) * .28} Q${ex} ${ey} ${ex + (hx - ex) * .28} ${ey + (hy - ey) * .28} L${hx} ${hy}`;
  return (
    <g className={back ? "athlete-arm is-far" : "athlete-arm is-near"} strokeLinecap="round" strokeLinejoin="round">
      <path d={path} stroke={back ? "#35566a" : "#54738a"} strokeWidth="5.45" fill="none" />
      <path d={path} stroke={ATHLETE_INK} strokeWidth="4.65" fill="none" />
      {part !== "lower" && <g className="athlete-sleeve" transform={`translate(${sx} ${sy}) rotate(${angle})`}>
        <path d={`M-3.1 0 C-3.1 -4.5 3.1 -4.5 3.1 0 L${width} ${cuff} Q0 ${cuff + .9} ${-width} ${cuff}Z`}
          fill={back ? "#191820" : "#2b2830"} stroke={back ? "#555867" : EDGE} strokeWidth=".6" />
        <path d={`M${.4 - width} ${cuff - 1} q${width - .4} .8 ${2 * width - .8} 0`} fill="none" stroke={SEAM} strokeWidth=".55" />
        {long && !back && <LudoLogo x={0} y={cuff / 2 - .7} h={Math.min(6.8, cuff - .5)} />}
      </g>}
      {!staffCenter && part !== "upper" && <circle className="athlete-hand" cx={hx} cy={hy} r="2.7" fill={ATHLETE_INK}
        stroke={joined ? "var(--kit-light, #8198a8)" : "#68889d"} strokeWidth=".52" />}
    </g>
  );
}, (a, b) => a.uniform === b.uniform && a.back === b.back && a.joined === b.joined &&
  a.part === b.part && samePoint(a.staffCenter, b.staffCenter) && samePoint(a.arm[0], b.arm[0]) &&
  samePoint(a.arm[1], b.arm[1]) && samePoint(a.arm[2], b.arm[2]));

/** Ogni mano porta sempre la sua luce. Una rientra mentre l'altra avanza. */
export function DualArm({ arm, uniform, back, active, color, hilt, angle, facing, lesson }: {
  arm: Arm; uniform: AthleteUniform; back: boolean; active: boolean; color: string; hilt?: AthleteProfile["hilt"]; angle: number; facing: number;
  lesson?: { arm: string; wrist: string };
}) {
  const [sx, sy] = arm[0];
  const [hx, hy] = arm[2]!;
  const { folded, lowered, raised } = dualTransforms(facing, angle);
  return (
    <g className="dual-arm" data-lesson-cycle={lesson && !back ? "" : undefined} data-active={active} data-hand={back ? "far" : "near"}
      style={{ transformOrigin: `${sx}px ${sy}px`, transform: active ? "none" : folded,
        animationName: lesson?.arm }}>
      <AthleteArm arm={arm} uniform={uniform} back={back} />
      <g transform={`translate(${hx} ${hy})`}>
        <g className="dual-wrist" style={{ transform: active ? raised : lowered, animationName: lesson?.wrist }}>
          <SportLight kind="dual" x={0} y={0} angle={0} color={color} hilt={hilt} />
        </g>
      </g>
    </g>
  );
}

/** Il busto copre la spalla lontana. La manica in primo piano porta il simbolo. */
export function AthleteArms({ shape, uniform, children, twin }: {
  shape: Pick<FigurePose, "arms" | "joined" | "staffCenter" | "frontal" | "guardLean">;
  uniform: AthleteUniform;
  children?: ReactNode;
  twin?: { color: string; hilt?: AthleteProfile["hilt"]; facing: number; alternate: boolean; angle: number };
}) {
  const [near, far] = shape.joined || shape.guardLean ? [shape.arms[1], shape.arms[0]] : shape.arms;
  if (twin) return (
    <g className="athlete-arms">
      <DualArm arm={near} uniform={uniform} {...twin} back active={twin.alternate} />
      {children}
      <DualArm arm={near} uniform={uniform} {...twin} back={false} active={!twin.alternate} />
    </g>
  );
  const secondArm = far && <AthleteArm arm={far} uniform={uniform} back joined={shape.joined} staffCenter={shape.staffCenter} />;
  return (
    <g className="athlete-arms" data-joined={shape.joined || undefined}>
      {!shape.frontal && secondArm}
      {children}
      {shape.frontal && secondArm}
      <AthleteArm arm={near} uniform={uniform} joined={shape.joined} staffCenter={shape.staffCenter} />
    </g>
  );
}

/** Variante della stessa gamba quando il piede arretrato è appoggiato a terra. */
function KneelingTrousers({ x, facing }: { x: number; facing: 1 | -1 }) {
  return (
    <g transform={`translate(${x} 0) scale(${facing} 1)`}>
      <path d="M-15 150H-4L0 134L10 137L9 150" fill="none" stroke={SHIRT} strokeWidth="8" strokeLinejoin="round" />
      <path d="M-15 147V153M6 150H13" stroke="#eef3f6" strokeWidth="2.4" strokeLinecap="round" />
      <LudoLogo x={9.5} y={144} h={7} />
    </g>
  );
}

/** Durante la rotolata si vedono le ginocchia raccolte e i talloni sotto il bacino. */
export function TuckedTrousers({ x, facing }: { x: number; facing: 1 | -1 }) {
  return (
    <g className="athlete-tuck" opacity="0" transform={`translate(${x} 0) scale(${facing} 1)`} strokeLinejoin="round">
      <path d="M-5 129 L9 126 L3 140" fill="none" stroke="#15151c" strokeWidth="8" />
      <path d="M0 129 L14 123 L10 137" fill="none" stroke={SHIRT} strokeWidth="8" />
      <path d="M-1 139 L6 142 M7 136 L14 138" stroke="#eef3f6" strokeWidth="2.4" strokeLinecap="round" />
      <LudoLogo x={12} y={131} h={7} angle={16} />
    </g>
  );
}

/** Le ginocchia passano davanti all'orlo della tunica, sotto le mani. */
function SeatedTrousers({ x, facing, seat }: { x: number; facing: 1 | -1; seat: NonNullable<FigurePose["seat"]> }) {
  const raised = seat === "knee-up";
  return (
    <g transform={`translate(${x} 0) scale(${facing} 1)`} strokeLinecap="round" strokeLinejoin="round">
      <path d="M-5 129L-13 128L6 133" fill="none" stroke="#15151c" strokeWidth="7" />
      <path d={raised ? "M4 132L13 121L21 133" : "M5 129L13 128L-6 133"}
        fill="none" stroke={SHIRT} strokeWidth="7" />
      <path d={raised ? "M3 134l5 1M20 135h6" : "M-9 134l-4-1M8 134l4-1"} stroke="#eef3f6" strokeWidth="2.2" />
      <LudoLogo x={raised ? 18 : 1} y={raised ? 128 : 131} h={6.5} angle={raised ? -33 : 76} />
    </g>
  );
}

/** Identica figura per la palestra a riposo, il duello, le pose finali e il podio. */
export function AthleteFigure({ x, facing, shape, uniform, gender, hair = defaultSceneHair(gender),
  body, rolling, twinColor, hilt, alternate, feet, bend, children }: {
  x: number;
  facing: 1 | -1;
  shape: FigurePose;
  uniform: AthleteUniform;
  gender?: AthleteProfile["gender"];
  hair?: AthleteProfile["hair"];
  body?: FighterBody;
  rolling?: boolean;
  twinColor?: string;
  hilt?: AthleteProfile["hilt"];
  alternate?: boolean;
  feet?: Footwork;
  /** Inclinazione del busto in gradi, compresi gli oggetti impugnati. */
  bend?: number;
  children?: ReactNode;
}) {
  const tilt = body === "lose-head" || body === "lose-knee" ? 7 * facing : shape.guardLean ?? 0;
  const dip = body === "lose-knee" ? 5 : body === "lose-head" ? 2 : 0;
  const blade = shape.blade;
  const twin = twinColor && alternate !== undefined && blade
    ? { color: twinColor, hilt, facing, alternate, angle: Math.atan2(blade[2] - blade[0], blade[1] - blade[3]) * 180 / Math.PI } : undefined;
  const hinge = bend ? `rotate(${bend} ${x} 127) ` : "";
  const { head: [hx, hy], headMotion } = shape;
  const headTransform = headMotion ? `rotate(${headMotion.tilt} ${hx} ${hy})` : undefined;
  const head = (
    <g className={body ? undefined : "athlete-torso"} transform={headTransform}>
      <AthleteHead at={shape.head} hair={hair} uniform={uniform} facing={facing} turn={headMotion?.turn} />
    </g>
  );
  const upperBody = (
    <>
      <AthleteArms shape={shape} uniform={uniform} twin={twin}>
        <g className={body ? undefined : "athlete-torso"}>
          <g transform={`translate(0 ${dip}) rotate(${tilt} ${x} 128)`}>
            <path d={`M${x} 100V106`} stroke={ATHLETE_INK} strokeWidth="5" />
            <AthleteTop x={x} uniform={uniform} facing={facing} freeArm={!twin && shape.arms.length === 1} twinColor={twinColor} hilt={hilt} />
          </g>
        </g>
        {shape.seat && <SeatedTrousers x={x} facing={facing} seat={shape.seat} />}
        {headMotion && head}
      </AthleteArms>
      {!headMotion && head}
      {children}
    </>
  );
  return (
    <g className="athlete-figure" data-gender={gender} data-hair={hair} transform={shape.seat ? "translate(0 14)" : undefined}>
      {gender && (
        <g className={body ? undefined : "athlete-torso"}>
          <g className="athlete-nape">
            <g transform={`${hinge}${headTransform ? headTransform + " " : ""}translate(${hx} ${hy - 96}) scale(${facing} 1)`}>
              <AthleteHair gender={gender} hair={hair} uniform={uniform} />
            </g>
          </g>
        </g>
      )}
      {shape.seat ? null : body === "lose-knee" ? <KneelingTrousers x={x} facing={facing} /> : (
        <g className={body ? undefined : "athlete-step"}>
          {feet && !body ? (
            <g transform={`translate(${x} 0)`}><WalkingTrousers stance={shape.stance ?? 8} feet={feet} /></g>
          ) : <Trousers x={x} stance={shape.stance} />}
        </g>
      )}
      {rolling && <TuckedTrousers x={x} facing={facing} />}
      {bend || headMotion ? <g transform={hinge}>{upperBody}</g> : upperBody}
    </g>
  );
}
