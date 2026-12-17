import { attackWrist, type AthleteProfile } from "./athleteMotion";
import { LIGHT_LENGTH, specialty } from "./athleteEquipment";
import { athletePose, type Point } from "./athleteShape";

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
  | { kind: "cut" | "parry"; tip: { x: number; y: number }; from?: number; targetY?: number }
  | { kind: "feint" | "evade" | "guard" };

/** Il polso guida l'elsa. Si interpola l'angolo, mai la distanza tra elsa e punta. */
export function bladeSweep(x: number, facing: 1 | -1, profile: AthleteProfile,
  start: BladeTarget, end: BladeTarget, progress: number) {
  const { form, branch } = profile;
  const special = specialty(branch);
  const [gx, gy, tx, ty] = athletePose(x, facing, "guard", { form, special }).blade;
  const guard = Math.atan2(ty - gy, (tx - gx) * facing);
  function grip(target: BladeTarget) {
    switch (target.kind) {
      case "guard": return { x: gx, y: gy, angle: guard };
      case "evade": return { x: gx - facing * 3, y: gy + 5, angle: -61 * degrees };
      case "feint": return { x: gx + facing * 3, y: gy - 4, angle: -47 * degrees };
      default: {
        const [reach, y] = attackWrist(form, special === "dual", target.targetY);
        const hx = x + reach * facing;
        return { x: hx, y, angle: Math.atan2(target.tip.y - y, (target.tip.x - hx) * facing) };
      }
    }
  }
  const a = grip(start);
  const b = grip(end);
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
  const length = LIGHT_LENGTH[special ?? "long"];
  // Durante un montante il polso si alza per tenere la punta sopra il campo.
  const dy = length * Math.sin(angle);
  hand[1] = Math.min(hand[1], 148 - dy);
  return { hand, tip: { x: hand[0] + facing * length * Math.cos(angle), y: hand[1] + dy } };
}
