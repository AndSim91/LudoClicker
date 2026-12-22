import { athletePose, athleteWalk, ponytail, stanceGeometry, type Arm, type AthleteShape, type FigurePose, type Point } from "./athleteShape";
import { acrobatics, FORM_MOTION, joinedHands, poseArms, type AthleteProfile } from "./athleteMotion";
import { specialty } from "./athleteEquipment";
import { typeAtDesk, workAtDesk } from "./typingPose";
import { halfLunge } from "./halfLunge";
import { bladeSweep } from "./bladeSweep";
import { derivedGuard } from "./derivedGuard";
import { oneHandGuard } from "./oneHandGuard";
import { twoHandGuard } from "./twoHandGuard";
import { forwardGuard } from "./forwardGuard";
import { headCut } from "./headCut";
import { backRin, forwardRin } from "./firstFormRin";
import { lookAtPlayer, recoilFromBlade } from "./bladeReactions";
import { raiseBlade } from "./raiseBlade";
import { walkForward } from "./walkForward";
import { walkAcross } from "./walkAcross";
import { raiseWalkingBlade } from "./raiseWalkingBlade";
import { armedGesture } from "./armedGesture";
import { presentWeapon } from "./presentWeapon";
import { salute } from "./salute";
import { bodyShape } from "./fighterBodies";
import { gestureDistance, gesturePose } from "./athleteGestures";

type Facing = 1 | -1;

function walking(x: number, facing: Facing, profile: AthleteProfile, lit: boolean) {
  const special = specialty(profile.branch);
  const shape = athleteWalk(x, facing, special ?? "long");
  const [hx, hy, tx, ty] = shape.blade;
  const joined = lit && joinedHands(profile.form, false, special);
  const hand: Point = [hx, hy];
  const arms = poseArms(x, facing, profile.form, hand, [tx, ty], joined, special);
  const staffCenter = joined && special === "staff" ? hand : undefined;
  return { ...shape, arms, joined, special, staffCenter };
}

// Pose con gambe separate per i due passi. La scena decide scala e ritmo.
function entrance() {
  const { head, blade } = athletePose(0, 1, "guard");
  const [x1, y1] = blade;
  return {
    head, blade,
    torso: `M0 104 L0 128 M0 110 L${x1} ${y1}`,
    legs: athleteWalk(0, 1).legs,
  };
}

function escape() {
  const walk = athleteWalk(0, 1);
  const arms: Arm[] = [
    [[5, 107], [12, 118], [19, 109]],
    [[-5, 107], [-15, 101], [-14, 90]],
  ];
  return { ...walk, arms, stance: 7, d: walk.d + " M0 110 L-15 101 L-14 90 M12 119 L20 109" };
}

function carry(x: number, facing: Facing) {
  const { head } = athleteWalk(x, facing);
  return { head, hand: [x + 9 * facing, 124] as [number, number], end: [x + 12 * facing, 132] };
}

function practice(x: number) {
  const { head, blade } = athletePose(x, 1, "guard");
  return { head, hand: [blade[0], blade[1]] as [number, number] };
}

const plantedFeet = () => ({ shift: 0, lift: 0 });

/** Avanza per primo il piede sul lato dello spostamento. L'altro fa da
 * perno e poi si richiama. Il peso è la frazione di strada già percorsa. */
function fencingStep(distance: number, weight: number) {
  if (distance === 0) return plantedFeet;
  const steps = Math.max(1, Math.ceil(Math.abs(distance) / 23));
  const travel = distance / steps;
  const phase = weight * steps % 1;
  return (side: number) => {
    const first = travel * side > 0;
    const p = Math.min(1, Math.max(0, (phase - (first ? 0 : .42)) / .58));
    const lift = Math.sin(p * Math.PI) * Math.min(1, Math.abs(travel) / 9);
    return { shift: travel * (p * p * (3 - 2 * p) - phase), lift };
  };
}

/** Il bastone oscilla più lentamente intorno alla presa. Le doppie preparano
 * la spada successiva durante il recupero, senza contare un nuovo attacco. */
function readyGuard(profile?: AthleteProfile, attacks = 0, phase: "idle" | "prepare" | "engaged" = "idle") {
  const turn = phase === "prepare" ? attacks + 1 : attacks;
  const alternate = turn > 0 && turn % 2 === 0;
  if (!profile || phase !== "idle") return { alternate };
  const weapon = specialty(profile.branch) ?? "long";
  if (weapon === "dual") return { alternate, weapon };
  const wave = FORM_MOTION[profile.form].guard;
  return {
    alternate, weapon,
    // La derivata a due mani è facoltativa. Le altre guardie di spada
    // lunga restano le stesse anche dopo un numero dispari di colpi.
    derived: weapon === "long" && profile.form === 3 && attacks % 2 === 0,
    single: weapon === "long" && (profile.form === 4 || profile.form === 5 || profile.form === 7),
    twoHands: weapon === "long" && profile.form === 6,
    forward: weapon === "long" && profile.form === 7,
    wave: weapon === "staff" ? { ...wave, ms: wave.ms * 1.12, lift: wave.lift * .8 } : wave,
  };
}

function hangingGuard(): AthleteShape {
  return {
    head: [5, 98],
    d: "M0 128 L3 105 M0 128 L-10 139 L-16 150 M0 128 L10 139 L15 150 M3 109 L14 93 L-1 80 M3 110 L17 99 L0 81",
    blade: [-0.5, 80.5, -34, 130],
  };
}

// Coordinate locali rivolte a destra, con l'appoggio a y=150 anche da seduti.
function standRelaxed(): FigurePose {
  return {
    head: [1, 96], stance: 6,
    arms: [
      [[-5, 107], [-11, 117], [-8, 128]],
      [[5, 107], [11, 116], [8, 127]],
    ],
  };
}

/** Il busto scende verso il tavolo. I gomiti si aprono e le mani si avvicinano sul piano. */
function restAtTable(settle = 1, nod = 0): FigurePose {
  const lift = 4 * settle * (1 - settle);
  return {
    head: [1 + .6 * settle + .6 * nod, 96 + 1.25 * nod],
    stance: 6,
    arms: [
      [[-5, 107], [-11, 117 - lift], [-8 + 7 * settle, 128 - 5 * settle - 6 * lift]],
      [[5, 107], [11, 116 + settle - lift], [8, 127 - 5 * settle - 5 * lift]],
    ],
  };
}

/** La lama scende verso il fianco mentre il busto si piega sulle anche. */
function bowWithBlade(form: AthleteProfile["form"], lower: number, bow: number) {
  const { arms, hand, angle } = raiseBlade(form, 17 + 14 * lower, -28 + 86 * lower, 3 + 88 * lower, standRelaxed().arms[0], "single");
  const pose: FigurePose = { arms, stance: 6, head: [.94 * bow, 96 + 1.8 * bow] };
  return { pose, hand, angle, bend: 24 * bow };
}

function foldArms(): FigurePose {
  return {
    head: [2, 96], stance: 7,
    arms: [
      [[-5, 107], [-8, 117], [6, 112]],
      [[5, 107], [10, 116], [-5, 111]],
    ],
  };
}

/** Mani a contatto davanti al petto, con i gomiti piegati. */
function clap(): FigurePose {
  return {
    head: [1.5, 96], stance: 7,
    arms: [
      [[-5.5, 107], [1, 115], [11.4, 104]],
      [[5.5, 107], [15, 114], [16.5, 102.2]],
    ],
  };
}

function sitCrossLegged(): FigurePose {
  return {
    head: [1, 96], seat: "crossed",
    arms: [
      [[-5, 107], [-9, 117], [-12, 126]],
      [[5, 107], [10, 118], [13, 126]],
    ],
  };
}

function sitKneeUp(): FigurePose {
  return {
    head: [3, 97], seat: "knee-up",
    arms: [
      [[-5, 107], [1, 116], [13, 118]],
      [[5, 107], [13, 117], [19, 124]],
    ],
  };
}

/** Vocabolario comune. Le pose sono locali, senza colori, timer o dipendenze dalle scene. */
export const POSES = {
  standRelaxed,
  restAtTable,
  foldArms,
  clap,
  sitCrossLegged,
  sitKneeUp,
  typeAtDesk,
  workAtDesk,
  stance: athletePose,
  stanceGeometry,
  derivedGuard,
  oneHandGuard,
  twoHandGuard,
  forwardGuard,
  headCut,
  backRin,
  forwardRin,
  bladeSweep,
  fencingStep,
  halfLunge,
  raiseBlade,
  bowWithBlade,
  readyGuard,
  result: bodyShape,
  recovery: acrobatics,
  walk: walking,
  walkForward,
  walkAcross,
  raiseWalkingBlade,
  presentWeapon,
  recoilFromBlade,
  lookAtPlayer,
  armedGesture,
  carry,
  practice,
  entrance,
  escape,
  salute,
  hangingGuard,
  guardWithTail: (x: number, facing: Facing) => ({ ...athletePose(x, facing, "guard"), tail: ponytail(x, facing) }),
  gesture: gesturePose,
  gestureDistance,
} as const;
