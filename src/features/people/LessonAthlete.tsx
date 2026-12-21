import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { AthleteArm, AthleteHead, AthleteTop, DualArm, TuckedTrousers } from "./AthleteFigure";
import { DirectedLight, SportLight } from "./AthleteLights";
import { ProfileHair } from "./AthleteHair";
import { AthleteHalfLunge } from "./AthleteHalfLunge";
import { POSES } from "./athletePoses";
import type { Point } from "./athleteShape";
import { DRILL_MS, drillAmplitude, NOVICE, singleStaffAttack, type AthleteProfile } from "./athleteMotion";
import { Trousers, Uniform } from "./instructorUniform";
import { specialty, type SceneWeapon } from "./athleteEquipment";
import { pickStaffMove, type KataLevel, type StaffMove } from "./instructorLesson";

const boxView = (x: number) => `${x - 50} 60 100 100`;

/** The staff turns around its hilt (V1 Otto, V3 Mulino, V4 Spazzata e cavatappi), a new move at every loop. */
function Staff({ x, f, color, hilt, level, delay, hand, joined, onCycle }: {
  x: number; f: 1 | -1; color: string; level: KataLevel; delay: number; hand: Point;
  hilt?: AthleteProfile["hilt"]; joined: boolean; onCycle: (single: boolean) => void;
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
          <SportLight hilt={hilt} kind="staff" x={0} y={0} angle={0} color={color} twoHands={joined} />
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
export function LessonAthlete({ x, f, level, delay, profile, color: defaultColor, tunic, sample }: {
  x: number;
  f: 1 | -1;
  level: KataLevel;
  delay: number;
  profile?: AthleteProfile & { saber?: string };
  color: string;
  tunic?: string;
  sample: SceneWeapon;
}) {
  const color = tunic ? defaultColor : profile?.saber ?? defaultColor;
  const hilt = tunic ? undefined : profile?.hilt;
  const form = profile?.form ?? level;
  const uniform = tunic ? "initiate" : profile?.uniform ?? NOVICE.uniform;
  const kind = profile ? specialty(profile.branch) ?? "long" : form <= 2 ? "long" : sample;
  const [singleStaff, setSingleStaff] = useState(false);
  if (form === 2) {
    return (
      <div className="iscene-form k2" data-form={form} data-specialty="long">
        <svg viewBox={boxView(x)} aria-hidden="true">
          <AthleteHalfLunge profile={tunic ? undefined : profile} x={x} facing={f} uniform={uniform} color={color} tunic={tunic} delay={delay} />
        </svg>
      </div>
    );
  }
  const attack = form === 5 || (kind === "staff" && singleStaff);
  const { head, arms, joined, staffCenter, stance, blade } = POSES.stance(x, f, attack ? "attack" : "guard", {
    form, special: kind === "long" ? undefined : kind, singleStaff,
  });
  const amplitude = drillAmplitude(form, !!joined);
  const motion = { x, f, level, delay, joined, amplitude };
  const hand = staffCenter ?? arms[0][2]!;
  const twin = { hilt, arm: arms[0], uniform, color, angle: f * (form === 5 ? 63 : 46), facing: f };
  const free = !joined && kind !== "dual";
  return (
    <div className={`iscene-form k${level}`} data-form={form} data-specialty={kind}
      style={{ "--f": f, "--drill": `${DRILL_MS[form]}ms`, "--delay": `${delay}s`, animationDelay: `${delay}s` } as CSSProperties}>
      {joined && <Arm {...motion}><AthleteArm arm={arms[0]} uniform={uniform} back joined part="upper" /></Arm>}
      {kind === "dual" && (
        <svg viewBox={boxView(x)} aria-hidden="true"><DualArm {...twin} back active={false} /></svg>
      )}
      <svg viewBox={boxView(x)} aria-hidden="true">
        {!tunic && <ProfileHair at={head} facing={f} profile={profile} />}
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
          <Staff hilt={hilt} x={x} f={f} hand={hand} color={color} level={level} delay={delay} joined={!!joined} onCycle={setSingleStaff} />
        </div>
      ) : (
        <Arm {...motion}>
          {joined && <AthleteArm arm={arms[0]} uniform={uniform} back joined part="lower" />}
          <AthleteArm arm={joined ? arms[1] : arms[0]} uniform={uniform} joined={joined} />
          <DirectedLight hilt={hilt} kind="long" line={blade} color={color} twoHands={joined} />
        </Arm>
      )}
      <svg viewBox={boxView(x)} aria-hidden="true">
        <AthleteHead at={head} facing={f} hair={tunic ? undefined : profile?.hair} uniform={uniform} />
      </svg>
    </div>
  );
}
