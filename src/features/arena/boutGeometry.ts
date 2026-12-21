import { pickTechniqueForm } from "../../game/athleteStats";
import { attackWrist, specialty, type AthleteProfile, type PairProfiles } from "../people/athleteMotion";
import type { BoutPosition, BoutSide, BoutStage, BoutTechniques, DroppedSaber } from "./boutChoreography";
import { LIGHT_LENGTH } from "../people/athleteEquipment";

type Point = { x: number; y: number };
interface Layout {
  profiles: PairProfiles;
  steps: [number, number];
  tips: Partial<Record<BoutSide, Point>>;
  contact?: Point;
}

// La tecnica annunciata in finale ha la precedenza. Le pose senza
// estrazione (es. chi evita il colpo decisivo) mantengono il profilo base.
export function boutProfiles(pair: PairProfiles, techniques?: BoutTechniques): PairProfiles {
  if (!techniques) return pair;
  const { attacker, motionForm, attackRoll, parryRoll } = techniques;
  function select(profile: AthleteProfile, side: BoutSide) {
    const forms = profile.repertoire;
    if (!forms?.length) return profile;
    const roll = side === attacker ? attackRoll : parryRoll;
    const form = side === attacker && motionForm && forms.includes(motionForm) ? motionForm
      : roll === undefined ? profile.form : pickTechniqueForm(forms, roll);
    return form === profile.form ? profile : { ...profile, form };
  }
  return [select(pair[0], "a"), select(pair[1], "b")];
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
  const leftAngle = Math.atan2(height - a.y, dx);
  const rightAngle = Math.atan2(height - b.y, gap - dx);
  return {
    steps: [steps[0] + shift, steps[1] - shift] as [number, number],
    angles: { a: leftAngle * 180 / Math.PI, b: rightAngle * 180 / Math.PI },
    tips: {
      a: tip(stage.left, 1, a, leftAngle),
      b: tip(stage.right, -1, b, rightAngle),
    },
    contact: { x: left + shift + a.offset + dx, y: height },
  };
}

export function dropLayout(stage: BoutStage, pair: PairProfiles, drop: DroppedSaber) {
  const profiles = boutProfiles(pair, drop.techniques);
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

export function boutLayout(stage: BoutStage, pair: PairProfiles, view: BoutPosition): Layout {
  const profiles = boutProfiles(pair, view.techniques);
  const { action, steps, poses } = view;
  if (!action || action.kind === "feint") return { profiles, steps, tips: {} };
  const side = action.attacker;
  if (action.kind === "cross") {
    const layout = crossing(stage, profiles, steps, action.height);
    // Durante la preparazione anche chi para può partire da una guardia esplicita.
    // Al contatto entrambe le punte tornano alla geometria esatta dell'incrocio.
    if (!view.effects.some((effect) => effect.kind === "clash")) {
      if (poses.a.angle !== undefined) layout.tips.a = tip(stage.left, 1, light(profiles[0]), poses.a.angle * Math.PI / 180);
      if (poses.b.angle !== undefined) layout.tips.b = tip(stage.right, -1, light(profiles[1]), poses.b.angle * Math.PI / 180);
    }
    return { profiles, ...layout };
  }

  const index = side === "a" ? 0 : 1;
  const dir = side === "a" ? 1 : -1;
  const base = side === "a" ? stage.left : stage.right;
  const arm = light(profiles[index], action.kind === "finish" ? action.y : undefined);
  // Il laterale tocca con il tratto finale della lama, lasciando la punta oltre il fianco.
  const reach = action.lateral ? arm.length * .88 : arm.length;
  const dy = action.y - arm.y;
  const dx = Math.sqrt(reach ** 2 - dy ** 2);
  const start = action.from * Math.PI / 180;
  const angle = start + (Math.atan2(dy, dx) - start) * (poses[side].sweep ?? 0);
  const landed: [number, number] = [...steps];
  landed[index] = action.x - base - dir * (arm.offset + dx);
  return { profiles, steps: landed, tips: { [side]: tip(base, dir, arm, angle) } };
}
