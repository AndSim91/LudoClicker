import { LEGENDARY_LOOKS } from "../../../content/athleteLooks";
import type { LudodexLegendary } from "../../../content/ludowiki";
import { getSecretLegendaryForms } from "../../../content/secretLegendaries";
import { athleteProfile, FORM_MOTION, type MotionForm } from "../../people/athleteMotion";
import { POSES } from "../../people/athletePoses";
import { ease, phase } from "../../people/sceneMotion";

const { sin, cos, PI } = Math;
const rad = PI / 180;
const wave = (a: number, b: number, t: number) => sin(PI * phase(a, b, t));
const rest = POSES.standRelaxed().arms[0];

// Rituale a spada lunga. Anche la replica senza iscritti conserva la posa
// del concept. La scheda dei Segreti stabilisce la Forma, non il salvataggio.
export function arrivalProfile(person?: LudodexLegendary) {
  const profile = athleteProfile(
    person?.secretLegendaryId ? getSecretLegendaryForms(person.secretLegendaryId) : ["form-3-long"],
    person?.id ?? "legendary", undefined, ["Spada Lunga"], person?.kind === "secret" ? "secret-legendary" : "legendary",
  );
  const look = person && LEGENDARY_LOOKS[person.id];
  return { ...profile, ...look, tail: look?.hair === "ponytail" };
}

export function escortPose(t: number, index: number, secret: boolean) {
  const clock = t - (secret ? 2.41 : .21) - Math.floor(index / 2) * .37;
  const settle = ease(.89, 1.45, clock);
  const breath = sin(index + 2.5 * t);
  const grip = POSES.raiseBlade(4,
    14 + 10 * ease(-.06, .83, clock) - 4 * settle,
    60 - 88 * ease(.03, .93, clock) + 5 * settle + breath * .64,
    101.5 - 104 * ease(.049, .94, clock) + 3.6 * settle + breath * .49,
    rest,
  );
  return {
    ...grip, stance: 7,
    nod: 1.6 * wave(.71, 1.49, clock) + .3 * breath,
    glow: .94 - .2 * settle,
    lit: secret ? 1 - ease(.31, .62, t) + ease(.13, .41, clock) : ease(.04, .38, clock),
  };
}

export function arrivalPose(t: number, form: MotionForm) {
  const progress = ease(2.27, 4.14, t);
  const step = progress * 4 * PI;
  const walking = wave(2.23, 4.15, t);
  const stride = walking * sin(step);
  const swing = walking * sin(step - .34);
  const { guard, joined, stance } = FORM_MOTION[form];
  const idle = ease(4.79, 5.29, t) * sin((t - 4.81) * 2 * PI * 1000 / guard.ms);
  // Prima si alza il gomito, poi ruota l'avambraccio. La lama si assesta per ultima.
  const rise = ease(3.44, 4.1, t), curl = ease(3.54, 4.19, t), turn = ease(3.555, 4.2, t);
  const lower = ease(4.33, 4.96, t), release = ease(4.43, 5.09, t);
  const upper = joined
    ? 6.6 + 1.6 * stride + 3.1 * wave(3.34, 3.98, t) - 14.4 * rise + 1.6 * lower - 3.1 * wave(4.36, 5.08, t) + .47 * idle
    : 13.5 + 4.3 * stride + 8 * rise - 3 * lower + .93 * idle;
  const forearm = joined ? 58 - 3.1 * swing - 99 * curl + 29 * lower + .9 * idle
    : 65 - 4 * swing - 90 * curl + 39 * lower + 1.6 * idle;
  const angle = joined ? 101 - 2.7 * swing - 101 * turn + 32 * release + guard.angle * idle * .55
    : 102 - 3.3 * swing - 101 * turn + 40 * release + guard.angle * .48 * idle;

  const armSwing = (26.3 - 6.1 * sin(step - .61) * walking + 9 * rise - 3.9 * lower) * rad;
  const ex = rest[0][0] - sin(armSwing) * 10.27, ey = rest[0][1] + cos(armSwing) * 10.27;
  const tilt = (5.8 + 7 * stride + 6.6 * rise - 4 * lower) * rad;
  const grip = POSES.raiseBlade(form, upper, forearm, angle, [
    rest[0], [ex, ey], [ex - 9.5 * sin(tilt), ey + 9.5 * cos(tilt)],
  ]);
  return {
    ...grip, walking, step, stride, progress,
    stance: 5.3 + (stance - 5.3) * ease(3.76, 4.36, t),
    lift: sin(t * 3) * .28 + (.84 * cos(2 * step) - .52) * walking,
    lean: 1.45 * (sin(step + .28) * walking + wave(3.65, 4.37, t)),
    nod: 1.4 * wave(4.29, 4.84, t) + 2.4 * ease(1.7, 2.1, t) * (1 - ease(2.54, 3.55, t)),
    lit: ease(2.01, 2.39, t),
  };
}
