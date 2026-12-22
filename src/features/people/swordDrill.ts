import { HILT_FRONT, LIGHT_LENGTH } from "./athleteEquipment";
import { FORM_MOTION, poseArms } from "./athleteMotion";
import { POSES } from "./athletePoses";
import type { Point } from "./athleteShape";
import { HEAD_CUT } from "./headCut";
import { SWORD_DRILLS, type SwordForm } from "./lessonTechniques";
import { blend, endpoint, mix, rad, type SwordPose } from "./longSwordPose";

const round = (n: number) => +n.toFixed(3);
const place = ([x, y]: Point, degrees: number) =>
  `translate(${round(x)}px,${round(y)}px) rotate(${round(degrees)}deg)`;

// Sceglie sempre l'arco breve per le articolazioni. La lama conserva invece
// tutti i giri del rin, anche passando due volte dalla verticale.
function limbTransforms() {
  const previous: number[] = [];
  return (a: Point, b: Point, i: number) => {
    const dx = b[0] - a[0], dy = b[1] - a[1];
    let rotation = Math.atan2(-dx, dy) / rad;
    rotation += 360 * Math.round(((previous[i] ?? rotation) - rotation) / 360);
    previous[i] = rotation;
    return place(a, rotation) + ` scaleY(${round(Math.hypot(dx, dy) / 10)})`;
  };
}

function transforms(p: SwordPose, limb: ReturnType<typeof limbTransforms>) {
  const { shape, travel, lean, angle, extent } = p;
  const [hx, hy] = shape.blade;
  function leg(side: number) {
    const { shift, lift } = p.feet(side);
    return `skewX(${round(Math.atan(shift / 22) / rad)}deg) scaleY(${round(1 - 2.5 * lift / 22)})`;
  }
  const [first, second] = shape.arms;
  return {
    step: `translateX(${round(travel)}px)`,
    front: leg(1), rear: leg(-1),
    torso: `rotate(${round(lean)}deg)`,
    head: place(shape.head, shape.headMotion!.tilt) + " translateY(-96px)",
    sleeve: limb(first[0], first[1], 0), arm: limb(first[1], first[2]!, 1),
    otherSleeve: limb(second[0], second[1], 2), otherArm: limb(second[1], second[2]!, 3),
    weapon: place([hx, hy], angle - lean),
    support: shape.joined ? "1" : "0",
    glow: `scaleY(${round((extent - HILT_FRONT.long) / (LIGHT_LENGTH.long - HILT_FRONT.long))})`,
  };
}

// Una sola serie di fotogrammi per Forma, condivisa da istruttore e allievi.
// Lo stop e il rilascio sono campioni esatti, anche a frequenze video basse.
function buildDrill(form: SwordForm) {
  const timing = form === 3 ? FORM_MOTION[3].guard : HEAD_CUT[form];
  const { ms } = timing;
  const name = SWORD_DRILLS[form];
  const times = new Set([0, ms]);
  if ("stop" in timing) {
    times.add(timing.stop);
    times.add(timing.release);
  }
  for (let t = 40; t < ms; t += 40) times.add(t);
  const limb = limbTransforms();
  const frames = [...times].sort((a, b) => a - b).map(t => ({
    at: round(100 * t / ms),
    parts: transforms(form === 3 ? POSES.derivedGuard(t) : POSES.headCut(form, t), limb),
  }));
  type Joint = keyof typeof frames[number]["parts"];
  function rules(part: Joint) {
    if (part === "support" && form !== 6) return "";
    const selector = part === "front" ? ".sword-legs > g:first-child" : part === "rear" ? ".sword-legs > g:last-child"
      : part === "glow" ? ".sport-glow" : part === "support" ? ".hilt-support" : ".sword-" + part;
    const property = part === "support" ? "opacity" : "transform";
    const keys = frames.filter(({ parts }, i) => parts[part] !== frames[i - 1]?.parts[part] ||
      parts[part] !== frames[i + 1]?.parts[part]);
    const initial = frames[0].parts[part];
    const target = `.iscene-form[data-technique="${name}"] ${selector}`;
    if (keys.length <= 2) return `${target}{${property}:${initial}}`;
    const motion = keys.map(({ at, parts }) => `${at}%{${property}:${parts[part]}}`).join("");
    return `@keyframes ${name}-${part}{${motion}}
      ${target}{${property}:${initial};animation:${name}-${part} ${ms}ms linear var(--delay) infinite}`;
  }
  const css = (Object.keys(frames[0].parts) as Joint[]).map(rules).join("\n");
  return { name, ms, css };
}

const cache = new Map<SwordForm, ReturnType<typeof buildDrill>>();
export function swordDrill(form: SwordForm) {
  const cached = cache.get(form);
  if (cached) return cached;
  const drill = buildDrill(form);
  cache.set(form, drill);
  return drill;
}

// Il giro di taglio e parata resta quello della lezione. Solo all'inizio
// e alla fine il braccio si raccoglie nella guardia della propria Forma.
function guardTransition(form: 4 | 5 | 6 | 7) {
  const joined = form === 6 || form === 7;
  const guard = form === 7 ? POSES.forwardGuard() : form === 6 ? POSES.twoHandGuard(form) : POSES.oneHandGuard(form);
  const active = joined ? POSES.stance(0, 1, "guard", { form: 1 })
    : POSES.stance(0, 1, "attack", { form, tip: form === 4 ? { x: 18, y: 76 } : undefined });
  const [hx, hy, tx, ty] = active.blade;
  const angle = Math.atan2(tx - hx, hy - ty) / rad;
  const limb = limbTransforms();
  const frames = Array.from({ length: 13 }, (_, i) => {
    const u = i / 12;
    const k = u * u * (3 - 2 * u);
    const at = i === 0 ? "0%,10%,92%,100%" : `${10 + i}%,${round(92 - 14 * u)}%`;
    const tilt = mix(guard.angle, angle, k);
    const wrist = blend(guard.hand, [hx, hy], k);
    const weapon = place(wrist, tilt);
    if ("arms" in guard) {
      const tip = endpoint(wrist, tilt, LIGHT_LENGTH.long);
      const forward = form === 7 ? POSES.forwardGuard(0, 1, 1 - k, { hand: wrist, tip }) : undefined;
      const [a, b] = forward?.arms ?? poseArms(0, 1, form, wrist, tip, true);
      return {
        at, weapon, sleeve: limb(a[0], a[1], 0), arm: limb(a[1], wrist, 1),
        otherSleeve: limb(b[0], b[1], 2), otherArm: limb(b[1], b[2]!, 3),
        torso: forward && `rotate(calc(var(--f) * ${round(forward.lean)}deg))`,
        support: forward && (forward.joined ? "1" : "0"),
      };
    }
    const shoulder = blend(guard.arm[0], active.arms[0][0], k);
    const elbow = blend(guard.arm[1], active.arms[0][1], k);
    return { at, weapon, sleeve: limb(shoulder, elbow, 0), arm: limb(elbow, wrist, 1) };
  });
  const name = "guard-return-" + form;
  const css = (["sleeve", "arm", "weapon", "otherSleeve", "otherArm", "torso", "support"] as const).map(part => {
    if (!frames[0][part]) return "";
    const selector = part === "support" ? ".hilt-support" : `.sword-${part}`;
    const property = part === "support" ? "opacity" : "transform";
    const keys = frames.map(frame => `${frame.at}{${property}:${frame[part]}}`).join("");
    return `@keyframes ${name}-${part}{${keys}}
      .${name} ${selector}{${property}:${frames[0][part]};animation:${name}-${part} var(--drill) linear var(--delay) infinite}`;
  }).join("\n");
  return { name, css };
}

export const guardTransitions = {
  4: guardTransition(4), 5: guardTransition(5), 6: guardTransition(6), 7: guardTransition(7),
};
