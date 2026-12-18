import { AthleteFigure } from "./AthleteFigure";
import { SportLight } from "./AthleteLights";
import { HILT_FRONT, LIGHT_LENGTH } from "./athleteEquipment";
import type { AthleteProfile } from "./athleteMotion";
import { POSES } from "./athletePoses";

const standing = POSES.walkForward(1, () => ({ x: 0, y: 0, size: 1 }), 2, 1, 8);

/** Presentazione frontale con spada lunga, condivisa da ingresso e ritratti. */
export function PresentationFigure({ profile, step = standing, lift = 1, light = 1, portrait = false }: {
  profile: AthleteProfile & { saber: string };
  step?: typeof standing;
  lift?: number;
  light?: number;
  portrait?: boolean;
}) {
  const { pose, hand, angle } = POSES.raiseWalkingBlade(step, profile.form, lift, 0, step.shape.arms[1], "vertical");
  return (
    <AthleteFigure x={0} facing={1} shape={pose} feet={step.feet}
      uniform={profile.uniform} gender={profile.gender} hair={profile.hair}>
      {!portrait && (
        <SportLight kind="long" x={hand[0]} y={hand[1]} angle={angle} color={profile.saber}
          off={light === 0} extent={HILT_FRONT.long + (LIGHT_LENGTH.long - HILT_FRONT.long) * light}
          twoHands={pose.joined} />
      )}
    </AthleteFigure>
  );
}
