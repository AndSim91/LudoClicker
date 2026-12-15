import { attackWrist, specialty, type AthleteProfile, type PairProfiles } from "../people/athleteMotion";
import type { BoutSide, BoutStage, BoutView, DroppedSaber } from "./boutChoreography";
import { LIGHT_LENGTH } from "../people/athleteEquipment";

type Point = { x: number; y: number };
interface Layout {
  steps: [number, number];
  tips: Partial<Record<BoutSide, Point>>;
  contact?: Point;
}

function light(profile: AthleteProfile, targetY?: number) {
  const kind = specialty(profile.branch);
  const [offset, y] = attackWrist(profile.form, kind === "dual", targetY);
  return { offset, y, length: LIGHT_LENGTH[kind ?? "long"] };
}

function tip(base: number, dir: number, arm: ReturnType<typeof light>, angle: number): Point {
  return {
    x: base + dir * (arm.offset + arm.length * Math.cos(angle)),
    y: arm.y + arm.length * Math.sin(angle),
  };
}

// A questa quota le due linee devono ancora avere un tratto luminoso oltre l'incrocio.
function span(arm: ReturnType<typeof light>, height: number) {
  return Math.sqrt((arm.length * .86) ** 2 - (arm.y - height) ** 2);
}

/** Le punte sono locali al gruppo che si sposta, la scintilla è nello spazio della scena. */
export function crossing(stage: BoutStage, profiles: PairProfiles, steps: [number, number], height: number) {
  const a = light(profiles[0]);
  const b = light(profiles[1]);
  const left = stage.left + steps[0];
  const right = stage.right + steps[1];
  const available = span(a, height) + span(b, height);
  const gap = Math.min(available, Math.max(24, right - left - a.offset - b.offset));
  const dx = gap * span(a, height) / available;
  const shift = (right - left - gap - a.offset - b.offset) / 2;
  return {
    steps: [steps[0] + shift, steps[1] - shift] as [number, number],
    tips: {
      a: tip(stage.left, 1, a, Math.atan2(height - a.y, dx)),
      b: tip(stage.right, -1, b, Math.atan2(height - b.y, gap - dx)),
    },
    contact: { x: left + shift + a.offset + dx, y: height },
  };
}

export function dropLayout(stage: BoutStage, profiles: PairProfiles, drop: DroppedSaber) {
  const { tips, steps } = crossing(stage, profiles, drop.steps, drop.height);
  const i = drop.side === "a" ? 0 : 1;
  const arm = light(profiles[i]);
  const x = i === 0 ? stage.left + arm.offset : stage.right - arm.offset;
  const bx = tips[drop.side].x - x;
  const by = tips[drop.side].y - arm.y;
  const start = Math.atan2(by, bx) * 180 / Math.PI;
  const spin = (i === 0 ? -540 : 360) - start;
  return { x: x + steps[i], y: arm.y, bx, by, dx: drop.dx, floor: 149 - arm.y, spin };
}

export function boutLayout(stage: BoutStage, profiles: PairProfiles, view: BoutView): Layout {
  const { action, steps, poses } = view;
  if (!action || action.kind === "feint") return { steps, tips: {} };
  const side = action.attacker;
  const index = side === "a" ? 0 : 1;
  const dir = side === "a" ? 1 : -1;
  const base = side === "a" ? stage.left : stage.right;
  const arm = light(profiles[index], action.kind === "finish" ? action.y : undefined);
  if (action.kind === "cross") {
    const layout = crossing(stage, profiles, steps, action.height);
    const angle = poses[side].angle;
    if (angle !== undefined) layout.tips[side] = tip(base, dir, arm, angle * Math.PI / 180);
    return layout;
  }

  // Sul punto finale la lunghezza rimane costante. È il passo a coprire la distanza.
  const dy = action.y - arm.y;
  const dx = Math.sqrt(arm.length ** 2 - dy ** 2);
  const start = action.from * Math.PI / 180;
  const angle = start + (Math.atan2(dy, dx) - start) * (poses[side].sweep ?? 0);
  const landed: [number, number] = [...steps];
  landed[index] = action.x - base - dir * (arm.offset + dx);
  return { steps: landed, tips: { [side]: tip(base, dir, arm, angle) } };
}
