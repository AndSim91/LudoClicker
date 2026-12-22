import { attackWrist, FORM_MOTION, GUARD_HAND, GUARD_TIP, joinedHands, poseArms, type MotionForm } from "./athleteMotion";
import { LIGHT_LENGTH, type SceneWeapon } from "./athleteEquipment";
import { highGuardArm, oneHandGuard, releaseGrip } from "./oneHandGuard";
import { forwardGuard } from "./forwardGuard";

/**
 * The stick athlete of the game (07/10): the same figure fights the Arena
 * finals, trains in the gym and goes to the events. Units of the gym: feet at
 * y 150, hips at 128, head at 96 (radius 7), limbs drawn with a 6-unit stroke.
 */
export const ATHLETE_INK = "#021e33";
export const ATHLETE_HEAD_R = 7;

export type Point = [number, number];
/** La spalla, poi la mano oppure il gomito e la mano. */
export type Arm = [Point, Point, Point?];
export const armPath = (arm: Arm) => `M${arm.join(" L")}`;

/** Nelle vecchie pose in silhouette le braccia partono dal centro del busto. */
export function atShoulder([[x, y], elbow, wrist]: Arm): Arm {
  return [[x + Math.sign(elbow[0] - x) * 5.5, y - 3], elbow, wrist];
}

export interface AthletePose extends AthleteShape {
  arms: Arm[];
  joined?: boolean;
  /** Solo il busto. Testa e braccia sono già nelle coordinate della scena. */
  lean?: number;
  staffCenter?: Point;
  blade: [number, number, number, number];
  /** Distanza tra il centro e il piede sinistro, in unità della palestra. */
  stance?: number;
  off?: boolean;
  fist?: Point;
}

export interface AthleteShape {
  head: [number, number];
  /** Torso, legs and arms, one stroked path. */
  d: string;
  /** The blade, hand to tip. */
  blade?: [number, number, number, number];
  /** A ponytail behind the head. */
  tail?: string;
}

/** Un atleta in attesa può stare a mani libere, anche seduto a terra. */
export type FigurePose = Pick<AthletePose, "head" | "arms" | "joined" | "staffCenter" | "stance" | "lean"> & {
  frontal?: boolean;
  headMotion?: { tilt: number; turn: number };
  blade?: AthletePose["blade"];
  seat?: "crossed" | "knee-up";
};

/** Torso and legs, standing on x. */
export const athleteBody = (x: number, stance = 8, neck = 104) =>
  `M${x} ${neck} L${x} 128 M${x} 128 L${x - stance} 150 M${x} 128 L${x + stance + 1} 150`;

/** Il profilo fissa la guardia. Durante il colpo prevalgono le coordinate della scena. */
export function athletePose(x: number, facing: 1 | -1, pose: "guard" | "attack", options: {
  form?: MotionForm;
  special?: "staff" | "dual";
  singleStaff?: boolean;
  hand?: Point;
  tip?: { x: number; y: number };
  targetY?: number;
  guardWeight?: number;
  unarmed?: boolean;
  declare?: boolean;
} = {}): AthletePose {
  const { form, unarmed, declare, guardWeight } = options;
  const guard = pose === "guard";
  const joined = !!form && !unarmed && !declare && joinedHands(form, guard, options.special, options.singleStaff);
  // La punta resta sul punto previsto dalla coreografia. In guardia le due
  // mani si avvicinano al busto senza distendere del tutto il gomito.
  const [offset, height] = !form ? [14, 116] : guard && (joined || options.special)
    ? GUARD_HAND : attackWrist(form, options.special === "dual", options.targetY);
  const resting = guard && !declare && !unarmed && !options.special && !options.hand && !options.tip;
  const ready = resting && (form === 4 || form === 5 || form === 6) ? oneHandGuard(form, x, facing) : undefined;
  const target: Point | undefined = options.tip && [options.tip.x, options.tip.y];
  let forward;
  if (form === 7 && joined && !options.special) {
    if (resting) forward = forwardGuard(x, facing);
    else if (guardWeight && options.hand && target) {
      forward = forwardGuard(x, facing, guardWeight, { hand: options.hand, tip: target });
    }
  }
  const grip = ready ?? forward;
  const hand: Point = options.hand ?? grip?.hand ?? [x + offset * facing, height];
  const tip: Point = target ?? grip?.tip ?? (guard
    ? [x + (options.special === "staff" ? offset : GUARD_TIP[0]) * facing, GUARD_TIP[1]] : [x + 44 * facing, 90]);
  const stance = form ? FORM_MOTION[form].stance : 8;
  const releasing = form === 6 && joined && !options.special && !!guardWeight;
  let arms: Arm[] = forward ? forward.arms : ready ? [ready.arm] : unarmed
    ? [atShoulder([[x, 110], [x + 12 * facing, 108], [x + 14 * facing, 98]])]
    : form ? poseArms(x, facing, form, hand, tip, joined, options.special) : [[[x, 110], hand]];
  if (form === 4 && !options.special && options.hand && !unarmed && !declare) {
    arms[0] = highGuardArm(x, facing, arms[0]);
  }
  if (releasing) arms = releaseGrip(x, facing, arms, tip, guardWeight);
  if (declare) arms.push(atShoulder([[x, 110], [x - 10 * facing, 96], [x - 10 * facing, 84]]));
  const blade: AthletePose["blade"] = [...hand, ...tip];
  const staffCenter = joined && options.special === "staff" ? hand : undefined;
  return { head: forward?.head ?? [x, 96], lean: forward?.lean, arms, joined: joined && !releasing, staffCenter, stance,
    d: `${athleteBody(x, stance)} ${arms.map(armPath).join(" ")}`, blade };
}

/** Someone walking past, arms by the sides and no blade. */
export const visitorShape = (x: number): AthleteShape => ({
  head: [x, 96],
  d: `M${x} 104 L${x} 128 M${x} 128 L${x - 7} 150 M${x} 128 L${x + 8} 150 M${x} 110 L${x - 6} 123 M${x} 110 L${x + 6} 122`,
});

/** A long ponytail falling behind the head, down to the shoulder blades. */
export const ponytail = (x: number, facing: 1 | -1) =>
  `M${x - 4 * facing} 90 Q${x - 11 * facing} 94 ${x - 9 * facing} 106 Q${x - 8 * facing} 113 ${x - 10 * facing} 119`;

/** Walking to or from the rack (13/10): blade held low ahead, two leg frames to alternate. */
export function athleteWalk(x: number, facing: 1 | -1, weapon: SceneWeapon = "long") {
  const hand = x + 12 * facing;
  // Mantieni la punta dieci unità sopra il pavimento con qualsiasi lunghezza.
  const handY = 119;
  const tipY = 140;
  const reach = Math.sqrt(LIGHT_LENGTH[weapon] ** 2 - (tipY - handY) ** 2);
  return {
    head: [x, 96] as [number, number],
    d: `M${x} 104 L${x} 128 M${x} 110 L${hand} ${handY}`,
    legs: [
      `M${x} 128 L${x - 8} 150 M${x} 128 L${x + 9} 150`,
      `M${x} 128 L${x - 2} 150 M${x} 128 L${x + 3} 150`,
    ] as const,
    blade: [hand, handY, hand + reach * facing, tipY] as [number, number, number, number],
  };
}
