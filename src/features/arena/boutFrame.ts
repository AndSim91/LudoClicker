import { POSES } from "../people/athletePoses";
import { HILT_FRONT, LIGHT_LENGTH, specialty } from "../people/athleteEquipment";
import type { BladeTarget } from "../people/bladeSweep";
import type { PairProfiles } from "../people/athleteMotion";
import type { Point } from "../people/athleteShape";
import type { BoutPosition, BoutSide, BoutStage, BoutView } from "./boutChoreography";
import { boutLayout } from "./boutGeometry";

type Layout = ReturnType<typeof boutLayout>;
type Frame = Layout & {
  feet?: Partial<Record<BoutSide, ReturnType<typeof POSES.fencingStep>>>;
  hands?: Partial<Record<BoutSide, Point>>;
  trails?: Partial<Record<BoutSide, string>>;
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
    ? { kind: "cut", from: action.from, targetY: action.y, tip: layout.tips[side]!, lateral: action.lateral }
    : { kind: "evade" };
  return { kind: attack ? "cut" : "parry", tip: layout.tips[side]! };
}

/** Un solo avanzamento per piedi e armi. Il contatto del copione ha la precedenza
 * anche se il browser ha saltato l'ultimo fotogramma del movimento. */
export function boutFrame(stage: BoutStage, profiles: PairProfiles, view: BoutView, progress?: number): Frame {
  const { action, origin, poses } = view;
  if (progress === undefined || !origin || poses.a.body || poses.b.body) return boutLayout(stage, profiles, view);
  const locked = view.hit || view.effects.some(e => e.kind === "clash") || (action && poses[action.attacker].sweep === 1);
  const p = locked ? 1 : progress;
  const end = destination(stage, profiles, view);
  if (p === 1 && (!action || action.kind === "cross")) return end;
  const start = destination(stage, profiles, origin);
  const frame: Frame = { profiles: end.profiles, steps: [...end.steps], tips: {} };
  const stride = p * p * (3 - 2 * p);
  for (const [index, side] of (["a", "b"] as const).entries()) {
    const distance = end.steps[index] - start.steps[index];
    frame.steps[index] = start.steps[index] + distance * stride;
    (frame.feet ??= {})[side] = POSES.fencingStep(distance, stride);
    if (poses[side].declare || poses[side].unarmed) continue;
    const a = target(origin, start, side);
    const b = target(view, end, side);
    const from = start.profiles[index], to = end.profiles[index];
    if (a.kind === "guard" && b.kind === "guard" && from.form === to.form) continue;
    const sweep = (time: number) => POSES.bladeSweep(
      index ? stage.right : stage.left, index ? -1 : 1, to, a, b, time, from.form,
    );
    const { hand, tip } = sweep(p);
    (frame.hands ??= {})[side] = hand;
    frame.tips[side] = tip;
    if (b.kind === "cut" && p < 1) {
      const previous = Math.max(0, p - 36 / view.moveMs);
      const prev = sweep(previous).tip;
      if (Math.hypot(prev.x - tip.x, prev.y - tip.y) > 4) {
        const mid = sweep((p + previous) / 2).tip;
        const cx = 2 * mid.x - (prev.x + tip.x) / 2;
        const cy = 2 * mid.y - (prev.y + tip.y) / 2;
        (frame.trails ??= {})[side] = `M${hand.join(" ")}L${prev.x} ${prev.y}Q${cx} ${cy} ${tip.x} ${tip.y}Z`;
      }
    }
  }
  return frame;
}
