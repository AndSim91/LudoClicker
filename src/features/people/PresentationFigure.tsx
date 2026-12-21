import { AthleteFigure } from "./AthleteFigure";
import { SportLight } from "./AthleteLights";
import { HILT_FRONT, LIGHT_LENGTH } from "./athleteEquipment";
import type { AthleteProfile } from "./athleteMotion";
import { POSES } from "./athletePoses";

const standing = POSES.walkForward(1, () => ({ x: 0, y: 0, size: 1 }), 2, 1, 8);

/** Presentazione frontale. Ingresso ed editor mantengono la spada lunga. */
export function PresentationFigure({ profile, step = standing, lift = 1, light = 1, weapon = "long", gesture }: {
  profile: AthleteProfile & { saber: string };
  step?: typeof standing;
  lift?: number;
  light?: number;
  weapon?: "none" | "long" | "specialty";
  gesture?: { movement: "recoilFromBlade" | "lookAtPlayer"; progress: number };
}) {
  const presentation = POSES.presentWeapon(step,
    weapon === "specialty" ? profile : { form: profile.form, uniform: profile.uniform }, lift);
  const motion = gesture && weapon === "long"
    ? POSES[gesture.movement](presentation.pose, presentation.lights[0].angle, gesture.progress)
    : undefined;
  const pose = motion?.pose ?? presentation.pose;
  const lights = motion ? [{ kind: "long" as const, hand: motion.hand, angle: motion.angle }] : presentation.lights;
  return (
    <AthleteFigure x={0} facing={1} shape={pose} feet={step.feet} bend={motion?.bend}
      uniform={profile.uniform} gender={profile.gender} hair={profile.hair}>
      {weapon !== "none" && lights.map(({ kind, hand, angle }, index) => (
        <SportLight key={index} kind={kind} x={hand[0]} y={hand[1]} angle={angle} color={profile.saber} hilt={profile.hilt}
          off={light === 0} extent={HILT_FRONT[kind] + (LIGHT_LENGTH[kind] - HILT_FRONT[kind]) * light}
          twoHands={pose.joined} />
      ))}
    </AthleteFigure>
  );
}
