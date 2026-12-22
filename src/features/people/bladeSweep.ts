import { attackWrist, type AthleteProfile } from "./athleteMotion";
import { LIGHT_LENGTH, specialty } from "./athleteEquipment";
import { stanceGeometry, type Point } from "./athleteShape";

// Ampiezza del caricamento e rapidità del taglio. La Forma 3 resta raccolta,
// la 5 carica il peso prima del colpo, la 7 parte subito.
const CUT = {
  1: { wind: 22, pace: 1.3 },
  2: { wind: 7, pace: .9 },
  3: { wind: 4, pace: 1 },
  4: { wind: 17, pace: 1.05 },
  5: { wind: 32, pace: 1.55 },
  6: { wind: 3, pace: .95 },
  7: { wind: 14, pace: .68 },
};

const mix = (a: number, b: number, p: number) => a + (b - a) * p;
const ease = (p: number) => p * p * (3 - 2 * p);
const degrees = Math.PI / 180;

export type BladeTarget =
  | { kind: "cut" | "parry"; tip: { x: number; y: number }; from?: number; targetY?: number; lateral?: boolean; wrist?: Point }
  | { kind: "feint" | "evade" | "lower" | "pressed" | "guard" };

type Grip = { x: number; y: number; angle: number };

/** La lama ruota verso chi guarda, poi attraversa il fianco. La vista appena
 * rialzata proietta il cerchio in un'ellisse. Al contatto la luce è di profilo. */
function lateralSweep(a: Grip, b: Grip, facing: 1 | -1, length: number, from: number, p: number) {
  const load = ease(Math.min(1, p / .44));
  const cut = ease(Math.max(0, (p - .44) / .56));
  const hand: Point = [
    mix(a.x, b.x, load) - facing * 6 * load * (1 - cut),
    mix(a.y, b.y, load) - 3 * load * (1 - cut),
  ];
  const pitch = mix(a.angle, 0, load) + b.angle * cut;
  const yaw = from * degrees * load * (1 - cut);
  const across = length * Math.cos(yaw);
  const depth = -length * .32 * Math.sin(yaw);
  return { hand, tip: {
    projected: true,
    x: hand[0] + facing * (across * Math.cos(pitch) - depth * Math.sin(pitch)),
    y: hand[1] + across * Math.sin(pitch) + depth * Math.cos(pitch),
  } };
}

/** Presa e bersaglio sono gli stessi per tutta la traiettoria, scia compresa. */
export function bladeSweep(x: number, facing: 1 | -1, profile: AthleteProfile,
  start: BladeTarget, end: BladeTarget, startForm = profile.form) {
  const { form, branch } = profile;
  const special = specialty(branch);
  function grip(target: BladeTarget, form: AthleteProfile["form"]) {
    if (target.kind === "cut" || target.kind === "parry") {
      const [reach, y] = target.wrist ?? attackWrist(form, special === "dual", target.targetY);
      const hx = x + reach * facing;
      return { x: hx, y, angle: Math.atan2(target.tip.y - y, (target.tip.x - hx) * facing) };
    }
    // Dopo la battuta dell'Ottava l'elsa resta sotto la linea del busto,
    // anche se la guardia di partenza era accanto al viso.
    if (target.kind === "pressed") return { x: x + facing * 10, y: 123, angle: 35 * degrees };
    // Per finte e schivate si porta la presa davanti al corpo, anche
    // quando il movimento parte con la mano accanto alla guancia.
    const pose = form === 4 && !special && target.kind !== "guard" ? "attack" : "guard";
    const [gx, gy, tx, ty] = stanceGeometry(x, facing, pose, { form, special }).blade;
    switch (target.kind) {
      case "guard": return { x: gx, y: gy, angle: Math.atan2(ty - gy, (tx - gx) * facing) };
      case "evade": return { x: gx - facing * 3, y: gy + 5, angle: -61 * degrees };
      case "lower": return { x: gx - facing * 3, y: gy + 5, angle: 36 * degrees };
      case "feint": return { x: gx + facing * 3, y: gy - 4, angle: -47 * degrees };
    }
  }
  const a = grip(start, startForm);
  const b = grip(end, form);
  const length = LIGHT_LENGTH[special ?? "long"];
  return (progress: number) => interpolate(a, b, facing, form, length, end, progress);
}

function interpolate(a: Grip, b: Grip, facing: 1 | -1, form: AthleteProfile["form"],
  length: number, end: BladeTarget, progress: number) {
  if (end.kind === "cut" && end.lateral && end.from !== undefined) {
    return lateralSweep(a, b, facing, length, end.from, progress);
  }
  const { pace, wind } = CUT[form];
  const p = end.kind === "cut" ? progress ** pace :
    end.kind === "parry" ? Math.min(1, progress * 1.24) : progress;
  const reach = ease(Math.min(1, p * (form === 2 ? 1.28 : 1.08)));
  const lift = end.kind === "cut" ? Math.sin(Math.PI * p) : 0;
  const hand: Point = [mix(a.x, b.x, reach), mix(a.y, b.y, reach) - lift * (form === 3 ? 1 : 3.5)];
  let angle = mix(a.angle, b.angle, ease(p)) - lift * wind * degrees;
  if (end.kind === "cut" && end.from !== undefined) {
    const loaded = end.from * degrees;
    angle = p < .3 ? mix(a.angle, loaded, ease(p / .3)) : mix(loaded, b.angle, ease((p - .3) / .7));
  }
  // Durante un montante il polso si alza per tenere la punta sopra il campo.
  const dy = length * Math.sin(angle);
  hand[1] = Math.min(hand[1], 148 - dy);
  return { hand, tip: { x: hand[0] + facing * length * Math.cos(angle), y: hand[1] + dy } };
}
