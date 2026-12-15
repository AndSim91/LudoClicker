import { LudoLogo, Trousers } from "./instructorUniform";
import type { JudgeShape } from "./judgeShape";

function JudgeUniform({ shape }: { shape: JudgeShape }) {
  const { x, facing } = shape;
  const seated = shape.pose === "seated";
  return (
    <g className="judge-uniform" transform={`translate(${x} 0) scale(${facing} 1)`}>
      {seated ? (
        <g>
          <path d="M-3 130V133H10L11 149" fill="none" stroke="#211f25" strokeWidth="8" strokeLinejoin="round" />
          <rect x={7} y={148} width={8} height={3} rx={1.2} fill="#eef3f6" />
          <LudoLogo x={10.7} y={143} h={8} />
        </g>
      ) : <Trousers x={0} f={facing} stance={7} />}
      <g transform={seated ? "translate(-3 6)" : undefined}>
        <path fill="#2479ca" stroke="#589ddd" strokeWidth=".7" strokeLinejoin="round"
          d="M-6 106H-3Q0 109 3 106H6L12 113L8 116L6 114V128H-6V114L-8 116L-12 113Z" />
        <path d="M-3 106Q0 110 3 106M-5 126H5" fill="none" stroke="#12538b" strokeWidth=".9" />
        <path d="M2 111Q2.4 112 4.5 110" fill="none" stroke="#e9f3ff" strokeWidth="1.2" strokeLinecap="round" />
      </g>
    </g>
  );
}

/**
 * The judge's figure from a judgeShape, for every scene with judges (the gym,
 * the Arena final). `prefix` names the scene's classes: «gym-judge» draws with
 * .gym-judge-ink/-limb/-phone, «fd-judge» with .fd-judge-*.
 * While reading (concept S2), the bowed head and the raised one cross-fade and
 * the tapping finger presses Servizio, whose screen lights at each press: all
 * on the figure, nothing in the air. The animations (skin-onde.css) last as long
 * as JUDGE_READ_MS and start when reading starts, since these elements mount then.
 */
export function JudgeFigure({
  shape,
  prefix,
  reading = false,
  cardArm = true,
}: {
  shape: JudgeShape;
  prefix: string;
  reading?: boolean;
  /** False while the card is up: the scene draws the raised arm itself. */
  cardArm?: boolean;
}) {
  const phone = shape.phone;
  const writing = reading && shape.tapArm !== undefined;
  return (
    <>
      <JudgeUniform shape={shape} />
      <circle className={writing ? `${prefix}-ink judge-head-down` : `${prefix}-ink`} cx={shape.head[0]} cy={shape.head[1]} r={6.5} />
      {writing && shape.headUp ? (
        <circle className={`${prefix}-ink judge-head-up`} cx={shape.headUp[0]} cy={shape.headUp[1]} r={6.5} />
      ) : null}
      {shape.arms ? <path className={`${prefix}-limb`} d={shape.arms} /> : null}
      {cardArm && shape.cardArm ? <path className={`${prefix}-limb`} d={shape.cardArm} /> : null}
      {phone ? <rect className={writing ? `${prefix}-phone judge-screen` : `${prefix}-phone`} x={phone[0]} y={phone[1]} width={6} height={9} rx={1} /> : null}
      {writing ? <path className={`${prefix}-limb judge-finger`} d={shape.tapArm} /> : null}
    </>
  );
}
