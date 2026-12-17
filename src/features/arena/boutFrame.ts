import { POSES } from "../people/athletePoses";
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
  const frame: Frame = { steps: [...end.steps], tips: {} };
  const stride = p * p * (3 - 2 * p);
  for (const [index, side] of (["a", "b"] as const).entries()) {
    const distance = end.steps[index] - start.steps[index];
    frame.steps[index] = start.steps[index] + distance * stride;
    (frame.feet ??= {})[side] = POSES.fencingStep(distance, stride);
    if (poses[side].declare || poses[side].unarmed) continue;
    const a = target(origin, start, side);
    const b = target(view, end, side);
    if (a.kind === "guard" && b.kind === "guard") continue;
    const sweep = (time: number) => POSES.bladeSweep(
      index ? stage.right : stage.left, index ? -1 : 1, profiles[index], a, b, time,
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
