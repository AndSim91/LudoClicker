import { LIGHT_LENGTH } from "./athleteEquipment";
import { FORM_MOTION } from "./athleteMotion";
import { ATHLETE_HEAD_R, athletePose, type Arm, type Point } from "./athleteShape";
import { IDLE_TRICK_MS } from "./instructorLesson";
import { blend, longGrip, mix, rad, turn, type SwordPose } from "./longSwordPose";
import { highGuardArm, oneHandGuard } from "./oneHandGuard";
import { twoHandGuard } from "./twoHandGuard";
import { ease, phase, pulse } from "./sceneMotion";

// Il tempo di esecuzione cambia, la curva originale resta intera anche in classe.
const firstCut = { ms: 3800, stop: 2240, release: 2610, step: 1140, retreat: 2820, reach: 66.4 };
const firstTime = (ms: number) => ms * 7 / 10;
export const HEAD_CUT = {
  1: {
    ms: firstTime(firstCut.ms), stop: firstTime(firstCut.stop), release: firstTime(firstCut.release),
    step: firstTime(firstCut.step), retreat: firstTime(firstCut.retreat), reach: firstCut.reach,
  },
  4: { ms: 4800, stop: 3240, release: 3690, step: 2140, retreat: 3940, reach: 68.9 },
  6: { ms: 3800, stop: 2330, release: 2720, step: 1350, retreat: 2930, reach: 68.9 },
} as const;
export type CutForm = keyof typeof HEAD_CUT;
export const HEAD_Y = 96 - ATHLETE_HEAD_R - .93;
const length = LIGHT_LENGTH.long;
const [gx, gy, tx, ty] = athletePose(0, 1, "guard", { form: 1 }).blade;
const slope = Math.atan2(tx - gx, gy - ty) / rad;
const [rx, ry] = athletePose(0, 1, "guard").blade;
const rinHand: Point = [rx, ry];

// Stessa curva ease-in-out della rotazione dell'istruttore a riposo.
function cssEase(u: number) {
  let t = u;
  for (let i = 0; i < 5; i++) {
    t -= (t * (1.26 + t * (-.78 + .52 * t)) - u) / (1.26 + t * (-1.56 + 1.56 * t));
  }
  return t * t * (3 - 2 * t);
}

function wristRin(t: number) {
  const u = phase(220, 220 + IDLE_TRICK_MS.a, t);
  const spin = 360 * (cssEase(phase(0, .28, u)) + cssEase(phase(.28, .55, u)));
  const arm = 6 * cssEase(1 - Math.abs(2 * u - 1));
  return { angle: spin + arm, hand: turn(rinHand, [6, 106], arm) };
}

// Il rin inverso attraversa il secondo giro e la discesa con velocità
// continua. In ogni nodo: millisecondi, gradi, gradi per millisecondo.
function inverseAngle(t: number, contact: number) {
  const keys = [[220, 0, 0], [640, 182, .695], [1060, 364, .29], [1510, 558, .518],
    [1910, 720, .31], [HEAD_CUT[6].stop, contact, 0]];
  for (let i = 1; i < keys.length; i++) {
    const [a, start, va] = keys[i - 1], [b, end, vb] = keys[i];
    if (t > b) continue;
    const u = phase(a, b, t);
    return mix(start, end, ease(a, b, t)) + (b - a) * u * (1 - u) * ((1 - u) * va - u * vb);
  }
  return contact;
}

function twoHandCut(t: number) {
  const { stop, release } = firstCut;
  const lift = ease(290, 1340, t), strike = ease(1170, stop, t), back = ease(release, 3580, t);
  const travel = 6.5 * pulse(1220, 2140, 2770, 3630, t);
  const guard: Point = [gx, gy];
  let hand = blend(guard, [14.5, 83.6], lift);
  hand[0] += 3.9 * Math.sin(lift * Math.PI);
  hand = blend(hand, [HEAD_CUT[1].reach - length, HEAD_Y], strike);
  hand[0] += 1.8 * Math.sin(strike * Math.PI);
  hand = blend(hand, guard, back);
  hand[1] -= Math.sin(back * Math.PI) * 3.1;
  const raised = mix(slope, -8, ease(490, 1270, t));
  const angle = mix(mix(raised, 90, ease(1280, stop, t)), slope, ease(release, 3410, t));
  return { hand, angle, travel, extent: length, lean: mix(-2.2 * lift, 7, strike) * (1 - back), lift, strike, back };
}

// Quando la lama passa di lato, la sua proiezione si accorcia verso il pavimento.
const projected = (angle: number) => length * (1 - .28 * Math.max(0, -Math.cos(angle * rad)) ** 3);

function rinCut(form: 4 | 6, t: number) {
  const inverse = form === 6;
  const { stop, release } = HEAD_CUT[form];
  const rin = wristRin(t);
  const lift = inverse ? ease(1290, 1965, t) : ease(1580, 2640, t);
  const strike = ease(inverse ? 1820 : 2400, stop, t);
  const back = ease(release, inverse ? 3650 : 4660, t);
  const travel = 6.5 * (inverse ? pulse(1450, 2250, 2870, 3620, t) : pulse(2180, 3120, 3830, 4650, t));
  const y = inverse ? 102.2 : 100.8;
  const dy = y - HEAD_Y;
  const contact = 720 + Math.acos(dy / length) / rad;
  let hand = blend(rin.hand, [18.7, 90], lift);
  hand[0] += (inverse ? 4.6 : 4.4) * Math.sin(Math.PI * lift);
  hand = blend(hand, [HEAD_CUT[form].reach - Math.sqrt(length ** 2 - dy ** 2), y], strike);
  if (!inverse) hand[0] += Math.sin(strike * Math.PI) * .7;
  hand = blend(hand, rinHand, back);
  hand[1] -= Math.sin(back * Math.PI) * 2.8;
  const swing = inverse ? inverseAngle(t, contact)
    : mix(mix(rin.angle, 723, ease(1700, 2650, t)), contact, ease(2600, stop, t));
  const angle = mix(swing, 720, ease(release, inverse ? 3490 : 4480, t));
  const extent = inverse ? projected(angle) : mix(projected(rin.angle), length, lift);
  const lean = mix((inverse ? -2.1 : -3) * lift, 7, strike) * (1 - back);
  return { hand, angle, extent, lean, travel, lift, strike, back };
}

export function headCut(form: CutForm, t: number): SwordPose {
  if (form === 1) t = t * firstCut.ms / HEAD_CUT[1].ms;
  const state = form === 1 ? twoHandCut(t) : rinCut(form, t);
  const { travel, lift, strike, back } = state;
  let { hand, angle, lean, extent } = state;
  // La presa si raccorda soltanto ai margini del rin. Il secondo giro
  // della Forma 6 prosegue direttamente nel fendente inverso.
  const guard = form === 6 ? twoHandGuard(6) : form === 4 ? oneHandGuard(4) : undefined;
  const held = form === 4 ? 1 - pulse(50, 350, 3970, 4680, t)
    : form === 6 ? 1 - pulse(80, 400, 2930, 3650, t) : 0;
  if (guard && held) {
    hand = blend(hand, guard.hand, held);
    angle = mix(angle, guard.angle + (t > HEAD_CUT[form].release ? 720 : 0), held);
    lean *= 1 - held;
    extent = mix(extent, length, held);
  }
  const upper = lift * (1 - back), up = upper * (1 - strike), cut = strike * (1 - back);
  const joined = form === 1;
  const grip = longGrip(form, joined, hand, angle, extent, travel, lean);
  const arms = grip.arms.map(([shoulder, , wrist], i): Arm => {
    const end = wrist!;
    const out: Point = joined ? (i ? [1.1, 103.3] : [6.7, 103.6]) : [6.7, 106.1];
    const s = blend(blend(shoulder, out, cut), i ? [1.6, 102.5] : [6.1, 102.3], up);
    const dx = end[0] - s[0], dy = end[1] - s[1], d = Math.hypot(dx, dy) || 1;
    const rest = i ? 11 : joined ? FORM_MOTION[form].arm : 10;
    const radius = rest + (i ? 1.9 : joined ? 2.75 : .6) * up + cut * (i ? -.1 : joined ? 1.3 : 0);
    const clearance = radius ** 2 - d * d / 4;
    const bend = Math.sqrt((clearance + Math.sqrt(clearance ** 2 + 36)) / 2);
    // L'inversione si legge dal gomito più basso, senza cambiare la mano.
    const dist = mix(bend, i ? 4.1 : joined ? 2.9 : form === 6 ? 5.7 : 2.7, cut);
    const mid = blend(s, end, .5 - (form === 6 ? cut * .065 : 0));
    const elbow: Point = [mid[0] - dy * dist / d, mid[1] + dx * dist / d];
    if (held && form === 4) return highGuardArm(0, 1, [s, elbow, end]);
    if (held && guard && "arms" in guard) {
      const [start, bend] = guard.arms[0];
      return [blend(s, start, held), blend(elbow, bend, held), end];
    }
    return [s, elbow, end];
  });
  if (!joined) {
    const gesture = form === 6 ? pulse(240, 900, 2820, 3620, t) : pulse(240, 900, 3910, 4600, t);
    const elbow = blend([-11, 115], [-13.2, 114], gesture);
    const palm = blend([-12, 124], [-7.6, 121], gesture);
    arms.push([[-5.5, 107], blend(elbow, [-15.3, 111.7], upper), blend(palm, [-12 - 8 * cut, 119 + 1.5 * cut], upper)]);
    // Il braccio di sostegno lascia la presa prima del giro e la ritrova
    // solo alla cintura. La lama resta guidata dal polso anteriore.
    if (held && guard && "arms" in guard) {
      const [shoulder, elbow, wrist] = arms[1];
      const support = guard.arms[1];
      const weight = held ** 2;
      const arc = Math.sin(Math.PI * weight);
      const bend = blend(elbow, support[1], weight);
      const palm = blend(wrist!, support[2]!, weight);
      bend[0] -= 4 * arc;
      palm[1] += 4 * arc;
      arms[1] = [shoulder, bend, palm];
    }
  }
  const { step, retreat } = form === 1 ? firstCut : HEAD_CUT[form];
  const stride = pulse(step, step + 630, retreat, retreat + 680, t);
  return {
    hand, tip: grip.tip, angle, lean, travel, extent,
    feet: side => ({
      shift: (side === 1 ? 10.3 * stride : 0) - travel, lift: side === 1 ? .83 * Math.sin(Math.PI * stride) : 0,
      kneeOffset: (side === 1 ? 1.7 : -.55) * cut, hip: side * 3,
    }),
    shape: {
      head: [-1.6 * up, 96 + 1.7 * up], headMotion: { tilt: -lean * .65 - 5 * up, turn: 0 },
      arms, joined: joined || (form === 6 && held === 1), stance: FORM_MOTION[form].stance, blade: grip.blade,
    },
  };
}
