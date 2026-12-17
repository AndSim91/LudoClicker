import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { AthleteArm, AthleteTop, DualArm, TuckedTrousers } from "./AthleteFigure";
import { SportLight } from "./AthleteLights";
import { POSES } from "./athletePoses";
import { ATHLETE_HEAD_R, ATHLETE_INK, type Point } from "./athleteShape";
import { NOVICE, singleStaffAttack, type AthleteProfile } from "./athleteMotion";
import { Trousers, Uniform } from "./instructorUniform";
import { BRANCH_WEAPON, type SceneWeapon } from "./athleteEquipment";
import { pickStaffMove, type KataLevel, type StaffMove } from "./instructorLesson";

const boxView = (x: number) => `${x - 50} 60 100 100`;

export function Blade({ x1, y1, x2, y2, color, width = 4 }: { x1: number; y1: number; x2: number; y2: number; color: string; width?: number }) {
  return (
    <g className="lesson-beam" strokeLinecap="round" style={{ transformOrigin: `${x1}px ${y1}px` }}>
      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={color} strokeWidth={width * 2} opacity={0.28} />
      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={color} strokeWidth={width} />
      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#fff" strokeWidth={width * 0.4} opacity={0.7} />
    </g>
  );
}

/** The staff turns around its hilt (V1 Otto, V3 Mulino, V4 Spazzata e cavatappi), a new move at every loop. */
function Staff({ x, f, color, level, delay, hand, joined, onCycle }: {
  x: number; f: 1 | -1; color: string; level: KataLevel; delay: number; hand: Point;
  joined: boolean; onCycle: (single: boolean) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const first = useMemo<StaffMove>(() => pickStaffMove(undefined), []);
  useEffect(() => {
    const element = ref.current;
    if (!element) return undefined;
    const next = (event: AnimationEvent) => {
      if (event.target !== element) return;
      element.dataset.move = pickStaffMove(element.dataset.move as StaffMove);
      onCycle(singleStaffAttack(Math.random));
      // Restarted right at the loop's end, still in step with the arm.
      element.style.animationDelay = "0s";
    };
    element.addEventListener("animationiteration", next);
    return () => element.removeEventListener("animationiteration", next);
  }, [onCycle]);
  return (
    <div className="iscene-staff-pos" style={{ "--hx": 50 + hand[0] - x, "--hy": hand[1] - 60, "--dir": f } as CSSProperties}>
      <div ref={ref} className={`iscene-staff k${level}`} data-move={first} style={{ "--dir": f, animationDelay: `${delay}s` } as CSSProperties}>
        <svg viewBox="-35 -35 70 70" aria-hidden="true">
          <SportLight kind="staff" x={0} y={0} angle={0} color={color} twoHands={joined} />
        </svg>
      </div>
    </div>
  );
}

/** One arm with its weapon, turning at the shoulder on the kata's beats. */
function Arm({ x, f, level, delay, children, joined = false, amplitude }: {
  x: number; f: 1 | -1; level: KataLevel; delay: number; children: ReactNode; joined?: boolean; amplitude: number;
}) {
  const pivot = joined ? 50 : 50 + 5.5 * f;
  return (
    <div className={`iscene-arm k${level}`} data-joined={joined || undefined}
      style={{ "--dir": f * amplitude, transformOrigin: `${pivot}% 47%`, animationDelay: `${delay}s` } as CSSProperties}>
      <svg viewBox={boxView(x)} aria-hidden="true">{children}</svg>
    </div>
  );
}


/** Lo stesso attore per chi guida la lezione e per chi la segue dalla fila opposta. */
export function LessonAthlete({ x, f, level, delay, profile, color, tunic, sample }: {
  x: number;
  f: 1 | -1;
  level: KataLevel;
  delay: number;
  profile?: AthleteProfile;
  color: string;
  tunic?: string;
  sample: SceneWeapon;
}) {
  const { form, branch } = profile ?? NOVICE;
  const uniform = tunic ? "initiate" : (profile ?? NOVICE).uniform;
  const kind = branch ? BRANCH_WEAPON[branch] : profile && form <= 2 ? "long" : sample;
  const [singleStaff, setSingleStaff] = useState(false);
  const attack = form === 5 || (kind === "staff" && singleStaff);
  const { arms, joined, staffCenter, stance, blade: [x1, y1, x2, y2] } = POSES.stance(x, f, attack ? "attack" : "guard", {
    form, special: kind === "long" ? undefined : kind, singleStaff,
  });
  const amplitude = form === 3 ? .48 : joined ? .65 : .85;
  const motion = { x, f, level, delay, joined, amplitude };
  const hand = staffCenter ?? arms[0][2]!;
  const twin = { arm: arms[0], uniform, color, angle: f * (form === 5 ? 63 : 46), facing: f };
  const free = !joined && kind !== "dual";
  return (
    <div className={`iscene-form k${level}`} data-form={form} data-specialty={kind}
      style={{ "--f": f, "--delay": `${delay}s`, animationDelay: `${delay}s` } as CSSProperties}>
      {joined && <Arm {...motion}><AthleteArm arm={arms[0]} uniform={uniform} back joined part="upper" /></Arm>}
      {kind === "dual" && (
        <svg viewBox={boxView(x)} aria-hidden="true"><DualArm {...twin} back active={false} /></svg>
      )}
      <svg viewBox={boxView(x)} aria-hidden="true">
        <g className="lesson-legs"><Trousers x={x} stance={stance} /></g>
        {form === 4 && <TuckedTrousers x={x} facing={f} />}
        {tunic ? <Uniform x={x} f={f} color={tunic} freeArm={free} /> :
          <AthleteTop x={x} facing={f} uniform={uniform} freeArm={free} />}
      </svg>
      {kind === "dual" ? (
        <svg viewBox={boxView(x)} aria-hidden="true"><DualArm {...twin} back={false} active /></svg>
      ) : kind === "staff" ? (
        <div className={`iscene-arm k${level}`} data-joined={joined || undefined}
          style={{ "--dir": f * amplitude, transformOrigin: `${joined ? 50 : 50 + 5.5 * f}% 47%`, animationDelay: `${delay}s` } as CSSProperties}>
          <svg viewBox={boxView(x)} aria-hidden="true">
            {joined && <AthleteArm arm={arms[0]} uniform={uniform} back staffCenter={staffCenter} part="lower" />}
            <AthleteArm arm={joined ? arms[1] : arms[0]} uniform={uniform} staffCenter={staffCenter} />
          </svg>
          <Staff x={x} f={f} hand={hand} color={color} level={level} delay={delay} joined={!!joined} onCycle={setSingleStaff} />
        </div>
      ) : (
        <Arm {...motion}>
          {joined && <AthleteArm arm={arms[0]} uniform={uniform} back joined part="lower" />}
          <AthleteArm arm={joined ? arms[1] : arms[0]} uniform={uniform} joined={joined} />
          <Blade x1={x1} y1={y1} x2={x2} y2={y2} color={color} />
        </Arm>
      )}
      <svg viewBox={boxView(x)} aria-hidden="true">
        <circle cx={x} cy={96} r={ATHLETE_HEAD_R} fill={ATHLETE_INK} />
      </svg>
    </div>
  );
}
