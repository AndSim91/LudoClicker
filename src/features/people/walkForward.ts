import type { Arm, FigurePose, Point } from "./athleteShape";
import { ease } from "./sceneMotion";

type Track = (distance: number) => { x: number; y: number; size: number };

// Passi verso la camera. Ogni piede resta sulle sue coordinate del pavimento
// finché non lascia terra, indipendentemente da prospettiva e spostamento del bacino.
export function walkForward(progress: number, track: Track, steps = 4, lead: 1 | -1 = 1, stance = 9) {
  const count = Math.max(2, Math.round(steps));
  const beat = Math.max(0, Math.min(1, progress)) * (count + 1);
  const step = Math.min(count, Math.floor(beat));
  const f = beat - step;
  const moving = step % 2 === 0 ? lead : -lead;
  const mid = Math.sin(f * Math.PI);
  const load = Math.min(1, beat, count + 1 - beat);
  const reach = step === 0 ? .5 * f * f : step === count ? count - .5 * (1 - f) ** 2 : beat - .5;
  const center = track(reach / count);
  const size = center.size;
  const weight = -moving * mid * load;
  const x = center.x + size * .96 * weight;
  const y = center.y - size * .72 * mid * mid * load;

  function footfall(side: number, mark: number) {
    const d = Math.max(0, Math.min(1, mark / count));
    const at = track(d);
    const spread = d === 1 ? stance : 4.65;
    return { x: at.x + side * (spread + .6) * at.size, y: at.y };
  }
  function feet(side: number) {
    const free = side === moving;
    const a = footfall(side, free ? step - 1 : step);
    const b = footfall(side, free ? step + 1 : step);
    const swing = ease(.04, .94, f);
    const lift = free ? Math.sin(Math.PI * ease(0, .97, f)) : 0;
    return {
      shift: (a.x + (b.x - a.x) * swing - x) / size - side * (stance + .6) - side * .53 * lift,
      depth: (a.y + (b.y - a.y) * swing - y) / size,
      lift,
    };
  }

  // La spalla avanza con il piede opposto. Quando la mano viene avanti
  // si vede meno avambraccio e il polso risale verso il centro della cintura.
  const swing = -moving * Math.cos(Math.PI * f) * load;
  function arm(side: 1 | -1): Arm {
    const forward = -side * swing;
    const front = Math.max(0, forward);
    const shoulder: Point = [side * (5.5 - .27 * forward), 107 + .42 * forward];
    const elbow: Point = [side * (9.5 - 1.15 * forward), 116.9 - .8 * front];
    const hand: Point = [side * (10.4 - 2.85 * forward), 126.2 - 5.2 * front - 1.8 * forward ** 2];
    return [shoulder, elbow, hand];
  }
  const shape: FigurePose = {
    frontal: true, stance, head: [.34 * weight, 96 + .28 * load * (1 - mid)],
    arms: [arm(1), arm(-1)],
  };
  return { x, y, size, shape, feet, weight, swing };
}
