import { athletePose, athleteWalk, ponytail, type AthleteShape, type Point } from "./athleteShape";
import { acrobatics, FORM_MOTION, joinedHands, poseArms, type AthleteProfile } from "./athleteMotion";
import { LIGHT_LENGTH, specialty } from "./athleteEquipment";
import { bodyShape } from "./fighterBodies";
import { gestureDistance, gesturePose } from "./athleteGestures";

type Facing = 1 | -1;

function walking(x: number, facing: Facing, profile: AthleteProfile, lit: boolean) {
  const shape = athleteWalk(x, facing);
  const [hx, hy, tx, ty] = shape.blade;
  const special = specialty(profile.branch);
  const joined = lit && joinedHands(profile.form, false, special);
  const hand: Point = [hx, hy];
  const arms = poseArms(x, facing, profile.form, hand, [tx, ty], joined, special);
  const staffCenter = joined && special === "staff" ? hand : undefined;
  return { ...shape, arms, joined, special, staffCenter };
}

// Pose con gambe separate per i due passi. La scena decide scala e ritmo.
function entrance() {
  const { head, blade: [x1, y1, x2, y2] } = athletePose(0, 1, "guard");
  return {
    head, blade: { x1, y1, x2, y2 },
    torso: `M0 104 L0 128 M0 110 L${x1} ${y1}`,
    legs: athleteWalk(0, 1).legs,
  };
}

function escape() {
  const walk = athleteWalk(0, 1);
  return { ...walk, d: walk.d + " M0 110 L-15 101 L-14 90 M12 119 L20 109" };
}

function carry(x: number, facing: Facing) {
  const { head } = athleteWalk(x, facing);
  return { head, hand: [x + 9 * facing, 124] as [number, number], end: [x + 12 * facing, 132] };
}

function practice(x: number) {
  const { head, blade } = athletePose(x, 1, "guard");
  return { head, hand: [blade[0], blade[1]] as [number, number] };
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
    wave: weapon === "staff" ? { ...wave, ms: wave.ms * 1.12, lift: wave.lift * .8 } : wave,
  };
}

/** Saluto collettivo. Il punto d'incontro è locale all'atleta, rispetto ai piedi. */
function salute(targetX: number, targetY: number, lift: number) {
  const { head, legs } = athleteWalk(0, 1);
  const [hx, hy] = athletePose(0, 1, "guard").blade;
  const shoulder = 110;
  const angle = lift * Math.PI / 180;
  const dx = targetX - (hx * Math.cos(angle) - (hy - shoulder) * Math.sin(angle));
  const dy = targetY + 150 - shoulder - (hx * Math.sin(angle) + (hy - shoulder) * Math.cos(angle));
  return {
    head, legs, shoulder, hx, hy: hy - shoulder, torso: "M0 104V128 M0 110L-6 119L-4 125",
    aim: Math.atan2(dy, dx) - angle, reach: (Math.hypot(dx, dy) + 8) / LIGHT_LENGTH.long,
    length: LIGHT_LENGTH.long,
  };
}

function hangingGuard(): AthleteShape {
  return {
    head: [5, 98],
    d: "M0 128 L3 105 M0 128 L-10 139 L-16 150 M0 128 L10 139 L15 150 M3 109 L14 93 L-1 80 M3 110 L17 99 L0 81",
    blade: [-0.5, 80.5, -34, 130],
    hilt: [4, 73, -0.5, 80.5],
  };
}

/** Vocabolario comune. Le pose sono locali, senza colori, timer o dipendenze dalle scene. */
export const POSES = {
  stance: athletePose,
  readyGuard,
  result: bodyShape,
  recovery: acrobatics,
  walk: walking,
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
