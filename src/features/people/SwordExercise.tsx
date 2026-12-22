import { AthleteArm, AthleteHead, AthleteTop } from "./AthleteFigure";
import { ProfileHair } from "./AthleteHair";
import { SportLight } from "./AthleteLights";
import { POSES } from "./athletePoses";
import { Uniform } from "./instructorUniform";
import type { AthleteProfile } from "./athleteMotion";
import type { SwordForm } from "./lessonTechniques";
import { guardTransitions, swordDrill } from "./swordDrill";
import type { AthleteUniform } from "./athleteUniform";
import { WalkingTrousers } from "./WalkingTrousers";

function ArmSegments({ uniform, back, joined, second, part }: {
  uniform: AthleteUniform; back?: boolean; joined?: boolean; second?: boolean; part?: "upper" | "lower";
}) {
  return (
    <>
      {part !== "lower" && <g className={second ? "sword-otherSleeve" : "sword-sleeve"}>
        <AthleteArm arm={[[0, 0], [0, 10], [0, 20]]} part="upper" uniform={uniform} back={back} joined={joined} />
      </g>}
      {part !== "upper" && <g className={second ? "sword-otherArm" : "sword-arm"}>
        <AthleteArm arm={[[0, -10], [0, 0], [0, 10]]} part="lower" uniform={uniform} back={back} joined={joined} />
      </g>}
    </>
  );
}

export function GuardedArm({ x, f, form, uniform, color, hilt, sleeve }: {
  x: number; f: 1 | -1; form: 4 | 5 | 6 | 7; uniform: AthleteUniform; color: string; hilt?: AthleteProfile["hilt"]; sleeve?: boolean;
}) {
  const { name, css } = guardTransitions[form];
  const joined = form === 6 || form === 7;
  return (
    <g className={name} transform={`translate(${x} 0) scale(${f} 1)`}>
      <ArmSegments uniform={uniform} back={joined} joined={joined} part={sleeve ? "upper" : joined ? "lower" : undefined} />
      {!sleeve && <>
        <style href={name} precedence="lesson">{css}</style>
        {joined && <ArmSegments uniform={uniform} second joined />}
        <g className="sword-weapon">
          <SportLight kind="long" x={0} y={0} angle={0} hilt={hilt} color={color} twoHands={joined} gripBands />
        </g>
      </>}
    </g>
  );
}

export function SwordExercise({ form, f, profile, tunic, color }: {
  form: SwordForm; f: 1 | -1; profile?: AthleteProfile; tunic?: string; color: string;
}) {
  const { name, css } = swordDrill(form);
  const { shape, feet } = form === 3 ? POSES.derivedGuard() : POSES.headCut(form, 0);
  const frontal = shape.frontal || form === 6;
  // Nel rin inverso l'avambraccio guida rimane in primo piano anche
  // dopo che il secondo braccio ha lasciato l'elsa.
  const joined = shape.joined && form !== 6;
  const uniform = tunic ? "initiate" : profile?.uniform ?? "novice";
  const arms = [0, 1].map(i => {
    const back = joined ? !i : !!i;
    return (
      <g key={i} className={!joined && back ? tunic ? "instructor-free-arm" : "athlete-free-arm" : undefined}>
        <ArmSegments uniform={uniform} back={back} joined={joined} second={!!i} />
      </g>
    );
  });
  return (
    <>
      <style href={name} precedence="lesson">{css}</style>
      <svg viewBox="-50 60 100 100" aria-hidden="true">
        <g transform={`scale(${f} 1)`}>
          <g className="sword-step">
            <g className="sword-legs"><WalkingTrousers feet={feet} stance={shape.stance!} /></g>
            <g className="sword-torso">
              {!tunic && <g className="sword-head"><ProfileHair profile={profile} at={[0, 96]} facing={1} /></g>}
              {!frontal && arms[joined ? 0 : 1]}
              {tunic ? <Uniform x={0} f={1} color={tunic} freeArm={false} /> :
                <AthleteTop x={0} facing={1} uniform={uniform} />}
              <g className="sword-head">
                <AthleteHead at={[0, 96]} facing={1} hair={tunic ? undefined : profile?.hair} uniform={uniform} />
              </g>
              {frontal ? <>{arms[1]}{arms[0]}</> : arms[joined ? 1 : 0]}
              <g className="sword-weapon" data-lesson-cycle="">
                <SportLight kind="long" color={color} hilt={tunic ? undefined : profile?.hilt}
                  x={0} y={0} angle={0} twoHands={shape.joined} gripBands />
              </g>
            </g>
          </g>
        </g>
      </svg>
    </>
  );
}
