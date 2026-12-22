import { useEffect, useEffectEvent, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { AthleteArm, AthleteHead, AthleteTop, DualArm, TuckedTrousers } from "./AthleteFigure";
import { DirectedLight, SportLight } from "./AthleteLights";
import { ProfileHair } from "./AthleteHair";
import { AthleteHalfLunge } from "./AthleteHalfLunge";
import { POSES } from "./athletePoses";
import type { Point } from "./athleteShape";
import { DRILL_MS, drillAmplitude, NOVICE, singleStaffAttack, type AthleteProfile } from "./athleteMotion";
import { Trousers, Uniform } from "./instructorUniform";
import { specialty, type SceneWeapon } from "./athleteEquipment";
import type { KataLevel } from "./instructorLesson";
import { dualLesson } from "./dualLesson";
import { halfLungeCSS } from "./halfLungeAnimation";
import { isLessonCycle, lessonProgram, pickTechnique, SWORD_DRILLS, type Technique } from "./lessonTechniques";
import { GuardedArm, SwordExercise } from "./SwordExercise";

const boxView = (x: number) => `${x - 50} 60 100 100`;

/** The staff turns around its hilt (V1 Otto, V3 Mulino, V4 Spazzata e cavatappi), a new move at every loop. */
function Staff({ x, f, color, hilt, level, delay, hand, joined, move }: {
  x: number; f: 1 | -1; color: string; level: KataLevel; delay: number; hand: Point;
  hilt?: AthleteProfile["hilt"]; joined: boolean; move: Technique;
}) {
  return (
    <div className="iscene-staff-pos" style={{ "--hx": 50 + hand[0] - x, "--hy": hand[1] - 60, "--dir": f } as CSSProperties}>
      <div className={`iscene-staff k${level}`} data-lesson-cycle="" data-move={move} style={{ "--dir": f, animationDelay: `${delay}s` } as CSSProperties}>
        <svg viewBox="-35 -35 70 70" aria-hidden="true">
          <SportLight hilt={hilt} kind="staff" x={0} y={0} angle={0} color={color} twoHands={joined} />
        </svg>
      </div>
    </div>
  );
}

/** One arm with its weapon, turning at the shoulder on the kata's beats. */
function Arm({ x, f, level, delay, children, joined = false, amplitude, cycle }: {
  x: number; f: 1 | -1; level: KataLevel; delay: number; children: ReactNode; joined?: boolean; amplitude: number; cycle?: boolean;
}) {
  const pivot = joined ? 50 : 50 + 5.5 * f;
  return (
    <div className={`iscene-arm k${level}`} data-joined={joined || undefined} data-lesson-cycle={cycle ? "" : undefined}
      style={{ "--dir": f * amplitude, transformOrigin: `${pivot}% 47%`, animationDelay: `${delay}s` } as CSSProperties}>
      <svg viewBox={boxView(x)} aria-hidden="true">{children}</svg>
    </div>
  );
}

interface LessonProps {
  x: number;
  f: 1 | -1;
  level: KataLevel;
  delay: number;
  profile?: AthleteProfile & { saber?: string };
  color: string;
  tunic?: string;
  sample: SceneWeapon;
}

/** Cambiare tecnica non smonta l'atleta. Un altro corso apre un nuovo repertorio. */
export function LessonAthlete(props: LessonProps) {
  const { profile, level, sample } = props;
  const form = profile?.form ?? level;
  const program = lessonProgram(form, profile ? specialty(profile.branch) ?? "long" : sample);
  return <Sequence key={`${form}-${program.weapon}`} {...props} program={program} />;
}

function Sequence({ x, f, level, delay: initialDelay, profile, color: defaultColor, tunic, program }: LessonProps & {
  program: ReturnType<typeof lessonProgram>;
}) {
  const color = tunic ? defaultColor : profile?.saber ?? defaultColor;
  const hilt = tunic ? undefined : profile?.hilt;
  const form = profile?.form ?? level;
  const uniform = tunic ? "initiate" : profile?.uniform ?? NOVICE.uniform;
  const { weapon: kind, step, moves } = program;
  const [{ move, singleStaff, restarted }, setAction] = useState(() => ({
    move: pickTechnique(moves), singleStaff: false, restarted: false,
  }));
  const actor = useRef<HTMLDivElement>(null);
  const next = useEffectEvent(() => {
    setAction({
      move: pickTechnique(moves, move),
      singleStaff: kind === "staff" && singleStaffAttack(Math.random),
      restarted: true,
    });
  });
  useEffect(() => {
    const element = actor.current;
    if (!element || moves.length === 1) return;
    const finish = (event: Event) => { if (isLessonCycle(event)) next(); };
    element.addEventListener("animationiteration", finish);
    return () => element.removeEventListener("animationiteration", finish);
  }, [moves]);
  const delay = kind === "long" && restarted ? 0 : initialDelay;
  if ((form === 1 || form === 3 || form === 4 || form === 6) && move === SWORD_DRILLS[form]) {
    return (
      <div className={`iscene-form k${level}`} data-form={form} data-specialty="long" data-technique={move} ref={actor}
        style={{ "--delay": `${delay}s` } as CSSProperties}>
        <SwordExercise form={form} f={f} profile={profile} color={color} tunic={tunic} />
      </div>
    );
  }
  if (move === "half-lunge") {
    return (
      <div className="iscene-form k2" data-form={form} data-specialty="long" data-technique={move} ref={actor}>
        <style href="lesson-half-lunge" precedence="lesson">{halfLungeCSS}</style>
        <svg viewBox={boxView(x)} aria-hidden="true">
          <AthleteHalfLunge profile={tunic ? undefined : profile} x={x} facing={f} uniform={uniform} color={color} tunic={tunic} delay={delay} />
        </svg>
      </div>
    );
  }
  const attack = (form === 5 && kind !== "long") || (kind === "staff" && singleStaff);
  // La lezione di Forma 7 usa i due bracci del taglio. La guardia
  // allontana il polso posteriore dall'elsa e inclina il busto.
  const forward = form === 7 && kind === "long";
  const torso = (part: ReactNode) => forward
    ? <g className="sword-torso" style={{ transformOrigin: `${x}px 128px` }}>{part}</g> : part;
  const { head, arms, joined, staffCenter, stance, blade } = POSES.stance(x, f, attack || forward ? "attack" : "guard", {
    form, special: kind === "long" ? undefined : kind, singleStaff,
  });
  const amplitude = drillAmplitude(form, !!joined);
  const armLevel: KataLevel = move === "cut" ? 1 : 3;
  const motion = { x, f, level: armLevel, delay, joined, amplitude };
  const hand = staffCenter ?? arms[0][2]!;
  const dual = move === "alternating" ? dualLesson(f, step === "drive") : undefined;
  const twin = { hilt, arm: arms[0], uniform, color, angle: dual?.angle ?? 0, facing: f, lesson: dual };
  const free = !joined && kind !== "dual";
  const highGuard = form === 4 && kind === "long";
  const face = (
    <svg viewBox={boxView(x)} aria-hidden="true">
      {torso(<AthleteHead at={head} facing={f} hair={tunic ? undefined : profile?.hair} uniform={uniform} />)}
    </svg>
  );
  return (
    <div className={`iscene-form k${level}${forward ? " guard-return-7" : ""}`} data-form={form} data-specialty={kind}
      data-technique={move} data-step={step} ref={actor}
      style={{ "--f": f, "--drill": `${DRILL_MS[form]}ms`, "--delay": `${delay}s`, animationDelay: `${delay}s` } as CSSProperties}>
      {dual && <style href={dual.wrist} precedence="lesson">{dual.css}</style>}
      {joined && <Arm {...motion} cycle={kind === "long"}>
        {kind === "long" && (form === 6 || form === 7)
          ? <GuardedArm x={x} f={f} form={form} uniform={uniform} color={color} sleeve />
          : <AthleteArm arm={arms[0]} uniform={uniform} back joined part="upper" />}
      </Arm>}
      {dual && (
        <svg viewBox={boxView(x)} aria-hidden="true"><DualArm {...twin} back active={false} /></svg>
      )}
      <svg viewBox={boxView(x)} aria-hidden="true">
        {!tunic && torso(<ProfileHair at={head} facing={f} profile={profile} />)}
        <g className="lesson-legs"><Trousers x={x} stance={stance} /></g>
        {step === "air" && <TuckedTrousers x={x} facing={f} />}
        {torso(tunic ? <Uniform x={x} f={f} color={tunic} freeArm={free} /> :
          <AthleteTop x={x} facing={f} uniform={uniform} freeArm={free} />)}
      </svg>
      {highGuard && face}
      {dual ? (
        <svg viewBox={boxView(x)} aria-hidden="true"><DualArm {...twin} back={false} active /></svg>
      ) : kind === "staff" ? (
        <div className={`iscene-arm k${level}`} data-joined={joined || undefined}
          style={{ "--dir": f * amplitude, transformOrigin: `${joined ? 50 : 50 + 5.5 * f}% 47%`, animationDelay: `${delay}s` } as CSSProperties}>
          <svg viewBox={boxView(x)} aria-hidden="true">
            {joined && <AthleteArm arm={arms[0]} uniform={uniform} back staffCenter={staffCenter} part="lower" />}
            <AthleteArm arm={joined ? arms[1] : arms[0]} uniform={uniform} staffCenter={staffCenter} />
          </svg>
          <Staff hilt={hilt} x={x} f={f} hand={hand} color={color} level={level} delay={restarted ? 0 : delay} joined={!!joined} move={move} />
        </div>
      ) : form === 4 || form === 5 || form === 6 || form === 7 ? (
        <Arm {...motion} cycle={!joined}>
          <GuardedArm x={x} f={f} form={form} uniform={uniform} color={color} hilt={hilt} />
        </Arm>
      ) : (
        <Arm {...motion} cycle={!joined}>
          {joined && <AthleteArm arm={arms[0]} uniform={uniform} back joined part="lower" />}
          <AthleteArm arm={joined ? arms[1] : arms[0]} uniform={uniform} joined={joined} />
          <DirectedLight hilt={hilt} kind="long" line={blade} color={color} twoHands={joined} />
        </Arm>
      )}
      {!highGuard && face}
    </div>
  );
}
