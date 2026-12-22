import { POSES } from "../people/athletePoses";
import { ease, phase } from "../people/sceneMotion";
import { ARM_CUT_HAND } from "../people/firstFormRin";
import { HILT_FRONT, LIGHT_LENGTH, specialty } from "../people/athleteEquipment";
import type { BladeTarget } from "../people/bladeSweep";
import type { PairProfiles } from "../people/athleteMotion";
import { OTTAVA, rinBinding, type BoutPosition, type BoutSide, type BoutStage, type BoutView } from "./boutChoreography";
import { boutLayout, crossing, placeHeadCut } from "./boutGeometry";

type Layout = ReturnType<typeof boutLayout>;
type Frame = Layout & {
  feet?: Partial<Record<BoutSide, ReturnType<typeof POSES.fencingStep>>>;
  trails?: Partial<Record<BoutSide, string>>;
  guardWeight?: Partial<Record<BoutSide, number>>;
};

/** Durante l'avvicinamento le due lame possono già incrociarsi prima della
 * battuta del copione. Si considerano i tratti luminosi, escludendo le else. */
export function bladeContact(frame: Frame, profiles: PairProfiles) {
  if (frame.contact) return frame.contact;
  const { hands, tips, steps } = frame;
  if (!hands?.a || !hands.b || !tips.a || !tips.b) return;
  const [ax, ay] = hands.a, [bx, by] = hands.b;
  const dx = tips.a.x - ax, dy = tips.a.y - ay;
  const ex = tips.b.x - bx, ey = tips.b.y - by;
  const det = dx * ey - dy * ex;
  if (Math.abs(det) < .001) return;
  const x = bx + steps[1] - ax - steps[0], y = by - ay;
  const u = (x * ey - y * ex) / det, v = (x * dy - y * dx) / det;
  const lit = (ratio: number, index: number) => {
    const weapon = specialty(profiles[index].branch) ?? "long";
    return ratio >= HILT_FRONT[weapon] / LIGHT_LENGTH[weapon] && ratio <= 1;
  };
  if (lit(u, 0) && lit(v, 1)) return { x: ax + steps[0] + dx * u, y: ay + dy * u };
}

// Il punto d'arrivo è quello della geometria di gara, anche quando il vecchio
// copione ha già azzerato la posa del vincitore per il rientro.
function destination(stage: BoutStage, profiles: PairProfiles, position: BoutPosition) {
  const { action, poses } = position;
  if (action?.kind !== "finish") return boutLayout(stage, profiles, position);
  const side = action.attacker;
  return boutLayout(stage, profiles, { ...position, poses: { ...poses, [side]: { ...poses[side], sweep: 1 } } });
}

function target({ action }: BoutPosition, layout: Layout, side: BoutSide): BladeTarget {
  if (!action) return { kind: "guard" };
  const attack = action.attacker === side;
  if (action.kind === "feint") return { kind: attack ? "feint" : "guard" };
  if (action.kind === "finish") return attack
    ? { kind: "cut", from: action.from, targetY: action.y, tip: layout.tips[side]!, lateral: action.lateral,
        wrist: action.rin === "Settima" ? ARM_CUT_HAND : undefined }
    : { kind: action.rin === "Ottava" ? "pressed" : action.headCut || action.rin ? "lower" : "evade" };
  return { kind: attack ? "cut" : "parry", tip: layout.tips[side]! };
}

// Un solo attacco. Il contatto scende con entrambe le lame e si scioglie
// prima del laterale, senza far ripartire i piedi o cambiare mano.
function forwardRinFrame(stage: BoutStage, end: Layout, attacker: BoutSide, ms: number) {
  const { steps, height } = rinBinding(attacker, ms);
  const bind = crossing(stage, end.profiles, steps, height);
  const final = ms >= OTTAVA.low;
  return {
    bind, final,
    contact: ms >= OTTAVA.bind && !final ? bind.contact : undefined,
    progress: final ? phase(OTTAVA.low, OTTAVA.hit, ms) : phase(0, OTTAVA.bind, ms),
  };
}

/** Fotogramma singolo per le scene senza interpolazione e per le anteprime. */
export function boutFrame(stage: BoutStage, profiles: PairProfiles, view: BoutView, progress?: number): Frame {
  const { action, poses } = view;
  if (progress === undefined && action?.kind === "finish" && action.rin) progress = poses[action.attacker].sweep ?? 0;
  if (progress === undefined) return boutLayout(stage, profiles, view);
  return prepareBoutMotion(stage, profiles, view)(progress);
}

/** Un solo piano per il movimento in corso. Durante la pressione il bersaglio
 * si sposta con l'incrocio e va invece ricalcolato ad ogni fotogramma. */
export function prepareBoutMotion(stage: BoutStage, profiles: PairProfiles, view: BoutView): (progress: number) => Frame {
  const { action, origin, poses } = view;
  if (!origin || poses.a.body || poses.b.body) {
    const still = boutLayout(stage, profiles, view);
    return () => still;
  }
  const clash = view.effects.some(e => e.kind === "clash");
  const locked = view.hit || (action && poses[action.attacker].sweep === 1);
  const pressure = (action?.kind === "finish" && action.rin === "Ottava") ||
    (action?.kind === "cross" && action.rin === "Disarmo");
  const hold = pressure ? OTTAVA.bind / view.moveMs : 1;
  const end = destination(stage, profiles, view);
  if ((locked || (clash && !pressure)) && (!action || action.kind === "cross")) return () => end;
  const start = destination(stage, profiles, origin);
  const motion = planFighters(stage, view, origin, start, end, pressure);
  return (progress) => {
    const p = locked ? 1 : clash ? Math.max(progress, hold) : progress;
    if (p === 1 && (!action || action.kind === "cross")) return end;
    const beat = pressure ? forwardRinFrame(stage, end, action.attacker, p * view.moveMs) : undefined;
    return interpolate(motion, p, beat);
  };
}

function planFighters(stage: BoutStage, view: BoutView, origin: BoutPosition, start: Layout, end: Layout, pressure: boolean) {
  const { action, poses, attacks } = view;
  const finish = action ?? origin.action;
  const fighters = (["a", "b"] as const).map((side, index) => {
    const base = index ? stage.right : stage.left;
    const dir: 1 | -1 = index ? -1 : 1;
    const from = start.profiles[index], to = end.profiles[index];
    const before = attacks[side] - Number(action?.attacker === side);
    const leavingGuard = !origin.action && POSES.readyGuard(from, before).derived;
    const entering = !action && POSES.readyGuard(to, attacks[side]).derived;
    const headCut = finish?.kind === "finish" && finish.attacker === side && finish.headCut
      ? { form: finish.headCut, x: finish.x } : undefined;
    const backRin = action?.kind === "finish" && action.attacker === side && action.rin === "Settima"
      ? action : undefined;
    const a = target(origin, start, side);
    const b = target(view, end, side);
    const idle = a.kind === "guard" && b.kind === "guard" && from.form === to.form;
    const sweep = pressure || headCut || backRin || idle || poses[side].declare || poses[side].unarmed
      ? undefined : POSES.bladeSweep(base, dir, to, a, b, from.form);
    return { side, index, base, dir, from, to, leavingGuard, entering, headCut, backRin, a, b, sweep };
  });
  return { stage, view, start, end, fighters };
}

function interpolate({ stage, view, start, end, fighters }: ReturnType<typeof planFighters>,
  p: number, beat?: ReturnType<typeof forwardRinFrame>): Frame {
  const { action, poses } = view;
  const frame: Frame = { profiles: end.profiles, steps: [...end.steps], tips: {} };
  if (beat?.contact) frame.contact = beat.contact;
  const u = beat?.progress ?? p;
  const stride = u * u * (3 - 2 * u);
  const fromSteps = beat?.final ? beat.bind.steps : start.steps;
  const toSteps = beat && !beat.final ? beat.bind.steps : end.steps;
  for (const fighter of fighters) {
    const { index, side, base, dir, from, to, entering, headCut, backRin } = fighter;
    const distance = toSteps[index] - fromSteps[index];
    frame.steps[index] = fromSteps[index] + distance * stride;
    (frame.feet ??= {})[side] = POSES.fencingStep(distance, stride);
    if (poses[side].declare || poses[side].unarmed) continue;
    const leaving = !beat?.final && fighter.leavingGuard;
    if (headCut) {
      placeHeadCut(frame, stage, side, headCut.form, headCut.x, p, (action ? start : end).steps[index], !action);
      if (leaving || entering) connectGuard(frame, side, index, base, dir, leaving ? p : 1 - p, .12);
      continue;
    }
    if (backRin) {
      const pose = POSES.backRin(from.form, p, backRin.y, frame.feet[side]!);
      (frame.swords ??= {})[side] = pose;
      (frame.hands ??= {})[side] = [base + dir * pose.hand[0], pose.hand[1]];
      frame.tips[side] = { x: base + dir * pose.tip[0], y: pose.tip[1] };
      if (leaving) connectGuard(frame, side, index, base, dir, p, .12);
      continue;
    }
    let { a, b, sweep } = fighter;
    const spinning = beat && !beat.final && action?.attacker === side;
    if (beat) {
      const parry = { kind: "parry" as const, tip: beat.bind.tips[side] };
      if (beat.final) a = parry;
      else b = parry;
      sweep = spinning
        ? (time: number) => POSES.forwardRin(base, dir, from.form, time, beat.bind.tips[side])
        : POSES.bladeSweep(base, dir, to, a, b, beat.final ? to.form : from.form);
    }
    if (!sweep) continue;
    const { hand, tip } = sweep(u);
    (frame.hands ??= {})[side] = hand;
    frame.tips[side] = tip;
    // In Forma 7 il braccio libero si accosta alla presa durante la
    // preparazione. Il colpo e l'incrocio mantengono le coordinate originali.
    if (to.form === 7 && !specialty(to.branch)) {
      const leavingGuard = a.kind === "guard" && from.form === 7;
      if (leavingGuard || b.kind === "guard") {
        (frame.guardWeight ??= {})[side] = 1 - ease(0, .48, leavingGuard ? u : 1 - u);
      }
    }
    if ((leaving || entering) && connectGuard(frame, side, index, base, dir, leaving ? u : 1 - u, .42)) continue;
    if ((b.kind === "cut" || spinning) && u < 1) {
      const duration = beat ? beat.final ? OTTAVA.hit - OTTAVA.low : OTTAVA.bind : view.moveMs;
      const previous = Math.max(0, u - 36 / duration);
      const prev = sweep(previous).tip;
      if (Math.hypot(prev.x - tip.x, prev.y - tip.y) > 4) {
        const mid = sweep((u + previous) / 2).tip;
        const cx = 2 * mid.x - (prev.x + tip.x) / 2;
        const cy = 2 * mid.y - (prev.y + tip.y) / 2;
        (frame.trails ??= {})[side] = `M${hand.join(" ")}L${prev.x} ${prev.y}Q${cx} ${cy} ${tip.x} ${tip.y}Z`;
      }
    }
  }
  return frame;
}

// Raccorda la presa alta solo nel tratto vicino alla guardia. Al contatto
// punta, incrocio e scintilla restano quelli del colpo o della parata.
function connectGuard(frame: Frame, side: BoutSide, index: number, x: number, dir: number, p: number, end: number) {
  if (p >= end) return false;
  const [hx, hy] = frame.hands![side]!, tip = frame.tips[side]!;
  const pose = POSES.derivedGuard(0, {
    hand: [(hx - x) * dir, hy], tip: [(tip.x - x) * dir, tip.y],
    weight: ease(0, end, p), form: frame.profiles[index].form,
  });
  (frame.swords ??= {})[side] = pose;
  frame.hands![side] = [x + dir * pose.hand[0], pose.hand[1]];
  frame.tips[side] = { x: x + dir * pose.tip[0], y: pose.tip[1] };
  return true;
}
