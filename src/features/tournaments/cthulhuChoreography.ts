import { hitSeal, RECOVERY_MS } from "../../game/cthulhuRitual";
import type { CthulhuTiming } from "../../game/types";
import { applyBoutEvent, decisive, decisiveMs, startBoutView, STRIKES, type BoutStrike } from "../arena/boutChoreography";
import { boutLayout } from "../arena/boutGeometry";
import { NOVICE } from "../people/athleteMotion";
import { POSES } from "../people/athletePoses";
import type { Gesture } from "../people/athleteGestures";
import { DUEL_LEFT, DUEL_RIGHT } from "./finalDuelTimeline";

type Point = { x: number; y: number };
const stage = { left: 0, right: DUEL_RIGHT - DUEL_LEFT };
const [hx, hy, gx, gy] = POSES.stance(0, 1, "guard").blade!;
export const PREPARE_MS = 320;

// Le stesse pose, lo stesso passo e lo stesso punto di contatto di «Guarda la finale».
// Sul molo il secondo posto dell'Arena è occupato da un tentacolo.
function recordMove(strike: BoutStrike) {
  const assault = { winner: "a" as const, strike };
  const duration = decisiveMs(assault, false);
  const frames: Point[] = [];
  let distance = 0;
  let contact: Point = { x: 0, y: 0 };
  let view = startBoutView();
  decisive((t, event) => {
    view = applyBoutEvent(view, { t, ...event });
    if (event.type === "pose" && event.side === "a" && event.pose.sweep !== undefined) {
      const { steps, tips } = boutLayout(stage, [NOVICE, NOVICE], view);
      distance = steps[0];
      frames.push(tips.a!);
    }
    if (event.type === "effect" && event.effect.kind === "touch") contact = event.effect;
  }, stage, 0, duration, assault);
  return { frames, distance, contact, duration };
}

type Motion = ReturnType<typeof recordMove>;
export type RitualMove = Motion & { leap?: boolean; opening?: Motion; gesture?: Gesture };
const moves = STRIKES.map(recordMove);
const leap = (move: Motion): RitualMove => ({ ...move, leap: true, duration: 390 });
const exchange = (move: Motion): RitualMove => ({ ...move, opening: moves[2], duration: 420 });
function variation(gesture: Gesture, motion: Motion, duration = 400): RitualMove {
  return { ...motion, gesture, duration, distance: POSES.gestureDistance(gesture, motion.contact) };
}

const overhead = variation("overhead", moves[4], 420);
const sweep = variation("sweep", moves[1]);
const diagonal = variation("diagonal", moves[1], 370);
const rising = variation("rising", moves[0]);
const whirl = variation("whirl", moves[2], 430);
const solo = [
  overhead, leap(moves[1]), sweep, exchange(moves[0]), diagonal, moves[2],
  rising, moves[0], whirl, moves[1], overhead, moves[4],
  leap(moves[3]), sweep, moves[3], rising, exchange(moves[4]), diagonal,
];

// Le variazioni sono solo coreografiche. Non rappresentano tecniche codificate.
export function ritualMove(turn: number, slot?: number): RitualMove {
  return slot === undefined ? solo[turn % solo.length] : moves[(slot + turn * 2) % moves.length];
}

function mix(a: Point, b: Point, k: number): Point {
  return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k };
}

// Anche nei passaggi più ampi il gesto ruota senza accorciarsi a metà strada.
function rotate(from: Point, target: Point, amount: number) {
  if (amount === 1) return target;
  const start = Math.atan2(from.y - hy, from.x - hx);
  const delta = Math.atan2(target.y - hy, target.x - hx) - start;
  const angle = start + Math.atan2(Math.sin(delta), Math.cos(delta)) * amount;
  const length = Math.hypot(from.x - hx, from.y - hy) * (1 - amount) + Math.hypot(target.x - hx, target.y - hy) * amount;
  return { x: hx + Math.cos(angle) * length, y: hy + Math.sin(angle) * length };
}

function smooth(value: number) {
  const t = Math.max(0, Math.min(1, value));
  return t * t * (3 - 2 * t);
}

function sample(move: Motion, progress: number) {
  const f = progress * (move.frames.length - 1);
  const i = Math.floor(f);
  return mix(move.frames[i], move.frames[Math.ceil(f)], f - i);
}

export const EXCHANGE_MS = 170;
const FOLLOW_MS = 255;
const ADVANCE = 19;
export const firstContact = (opening: Motion) => ({ x: opening.contact.x - ADVANCE, y: opening.contact.y });

// Il tentacolo avanza verso il primo contatto e si ritrae prima del secondo.
function motionAt(move: RitualMove, timing: CthulhuTiming | undefined, elapsed: number) {
  const success = timing && hitSeal(timing);
  const limit = success ? 1 : timing === "early" ? .55 : timing === "late" ? .28 : 0;
  if (move.opening && (!success || elapsed < FOLLOW_MS)) {
    const motion = move.opening;
    const progress = limit * smooth(elapsed / EXCHANGE_MS);
    const follow = success ? smooth((elapsed - EXCHANGE_MS) / (FOLLOW_MS - EXCHANGE_MS)) : 0;
    const distance = motion.distance - ADVANCE;
    const contact = firstContact(motion);
    return {
      motion, progress, distance,
      step: distance * progress,
      target: rotate(sample(motion, progress), move.frames[0], follow),
      contact: mix(move.contact, contact, progress * (1 - follow)),
      trail: follow === 0,
    };
  }
  const start = move.opening ? FOLLOW_MS : 0;
  const offset = move.opening ? move.opening.distance - ADVANCE : 0;
  const progress = limit * smooth((elapsed - start) / (move.duration - start));
  const distance = move.distance - offset;
  return {
    motion: move, progress, distance,
    step: offset + distance * progress,
    target: sample(move, progress), contact: move.contact, trail: true,
  };
}

/** Un solo orologio per il passo, il gesto, la scia e la reazione del molo. */
export function actionPose(move: RitualMove, timing: CthulhuTiming | undefined, elapsed: number, together: boolean) {
  const success = timing && hitSeal(timing);
  const frame = motionAt(move, timing, elapsed);
  const reset = smooth((elapsed - move.duration - 65) / (RECOVERY_MS - move.duration - 65));
  const balance = timing && !success ? Math.sin(elapsed / RECOVERY_MS * Math.PI) : 0;
  const step = together ? 0 : frame.step * (1 - reset);
  const strength = frame.step / move.distance * (1 - reset);
  if (move.gesture) {
    const pose = POSES.gesture(move.gesture, frame.progress, reset, balance, together ? 0 : frame.distance, !!success);
    return { ...pose, strength, step, jump: 0, contact: frame.contact };
  }
  const target = rotate({ x: gx, y: gy }, frame.target, timing ? 1 - reset : smooth(elapsed / PREPARE_MS));
  const lift = Math.max(0, target.y - 147);
  const tip = { x: target.x, y: target.y - lift };
  const hand = { x: hx, y: hy - lift };
  const flight = move.leap && success ? Math.min(1, elapsed / move.duration) : 0;
  const jump = 4 * flight * (1 - flight);
  const landing = move.leap && success ? Math.max(0, 1 - Math.abs(elapsed - move.duration) / 100) : 0;
  const tilt = strength * 5 - balance * 7 + jump * 4;
  const dip = strength * 4 + balance * 8 + landing * 6;
  const arc = success && frame.trail && reset === 0 ? frame.motion.frames.flatMap((point, i, frames) => {
    const t = i / (frames.length - 1);
    if (t >= frame.progress || t < frame.progress - .57) return [];
    return [`${point.x + (t - frame.progress) * (together ? 0 : frame.distance)} ${Math.min(point.y, 147)}`];
  }) : [];
  const trail = arc.length
    ? `M${hand.x} ${hand.y}L${arc.join(" ")} ${tip.x} ${tip.y}Z` : undefined;
  return { step, tip, tilt, dip, strength, trail, hand, jump, contact: frame.contact, other: undefined, edge: undefined };
}
