import { attackWrist, FORM_MOTION, GUARD_HAND, joinedHands, poseArms, type MotionForm } from "./athleteMotion";
import { LIGHT_LENGTH, type SceneWeapon } from "./athleteEquipment";
import { highGuardArm, oneHandGuard } from "./oneHandGuard";
import { twoHandGuard } from "./twoHandGuard";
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
  /** Rotazione del solo busto. La posa ha già posizionato testa e braccia. */
  guardLean?: number;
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
export type FigurePose = Pick<AthletePose, "head" | "arms" | "joined" | "staffCenter" | "stance" | "guardLean"> & {
  frontal?: boolean;
  headMotion?: { tilt: number; turn: number };
  blade?: AthletePose["blade"];
  seat?: "crossed" | "knee-up";
};

/** Torso and legs, standing on x. */
export const athleteBody = (x: number, stance = 8, neck = 104) =>
  `M${x} ${neck} L${x} 128 M${x} 128 L${x - stance} 150 M${x} 128 L${x + stance + 1} 150`;

/** Il profilo fissa la guardia. Durante il colpo prevalgono le coordinate della scena. */
export function stanceGeometry(x: number, facing: 1 | -1, pose: "guard" | "attack", options: {
  form?: MotionForm;
  special?: "staff" | "dual";
  singleStaff?: boolean;
  hand?: Point;
  tip?: { x: number; y: number };
  targetY?: number;
  guardWeight?: number;
  unarmed?: boolean;
  declare?: boolean;
} = {}): Omit<AthletePose, "d"> {
  const { form, unarmed, declare } = options;
  const guard = pose === "guard";
  const joined = !!form && !unarmed && !declare && joinedHands(form, guard, options.special, options.singleStaff);
  // La punta resta sul punto previsto dalla coreografia. In guardia le due
  // mani si avvicinano al busto senza distendere del tutto il gomito.
  const [offset, height] = !form ? [14, 116] : guard && (joined || options.special)
    ? GUARD_HAND : attackWrist(form, options.special === "dual", options.targetY);
  const resting = guard && !declare && !unarmed && !options.special && !options.hand && !options.tip;
  const stance = form ? FORM_MOTION[form].stance : 8;
  if (form === 7 && !declare && !unarmed && !options.special) {
    const line = options.hand && options.tip && { hand: options.hand, tip: [options.tip.x, options.tip.y] as Point };
    if (resting || (options.guardWeight && line)) {
      const { hand, tip, head, lean, arms, joined } = forwardGuard(x, facing, options.guardWeight, line);
      return { head, guardLean: lean, arms, joined, stance, blade: [...hand, ...tip] };
    }
  }
  const ready = resting && (form === 4 || form === 5) ? oneHandGuard(form, x, facing)
    : resting && form === 6 ? twoHandGuard(form, x, facing) : undefined;
  const hand: Point = options.hand ?? ready?.hand ?? [x + offset * facing, height];
  const tip: Point = options.tip ? [options.tip.x, options.tip.y]
    : ready ? ready.tip
    : guard ? [x + (options.special === "staff" ? offset : 18) * facing, 76] : [x + 44 * facing, 90];
  const arms: Arm[] = ready ? ("arms" in ready ? ready.arms : [ready.arm]) : unarmed
    ? [atShoulder([[x, 110], [x + 12 * facing, 108], [x + 14 * facing, 98]])]
    : form ? poseArms(x, facing, form, hand, tip, joined, options.special) : [[[x, 110], hand]];
  if (form === 4 && !options.special && options.hand && !unarmed && !declare) {
    arms[0] = highGuardArm(x, facing, arms[0]);
  }
  if (declare) arms.push(atShoulder([[x, 110], [x - 10 * facing, 96], [x - 10 * facing, 84]]));
  const blade: AthletePose["blade"] = [...hand, ...tip];
  const staffCenter = joined && options.special === "staff" ? hand : undefined;
  return { head: [x, 96], arms, joined, staffCenter, stance, blade };
}

/** La figura in divisa usa direttamente le articolazioni. Solo la silhouette
 * richiede un tracciato unico per busto, gambe e braccia. */
export function stancePath(x: number, { stance, arms }: Pick<AthletePose, "stance" | "arms">) {
  return `${athleteBody(x, stance)} ${arms.map(armPath).join(" ")}`;
}

export function athletePose(...args: Parameters<typeof stanceGeometry>): AthletePose {
  const shape = stanceGeometry(...args);
  return { ...shape, d: stancePath(args[0], shape) };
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
