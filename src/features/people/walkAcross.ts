import { ease, phase } from "./sceneMotion";

/** Camminata di tre quarti verso destra. Gli appoggi sono punti fissi del
 * pavimento rispetto all'arrivo. A ogni passo la gamba libera supera l'altra. */
export function walkAcross(progress: number, dx: number, dy: number, strides = 3, stance = 6) {
  const count = strides * 2;
  const beat = progress * count;
  const index = Math.min(count - 1, Math.floor(beat));
  const moving = index % 2 ? 1 : -1;
  const t = beat - index;
  const swing = phase(.05, .94, t);
  const turn = ease(0, 1, swing);
  const lift = swing === 1 ? 0 : Math.sin(Math.PI * swing);
  const load = ease(0, .75, Math.min(beat, count - beat));
  const rise = .5 * lift * lift;
  // Solo partenza e arrivo modulano la velocità. Fra gli appoggi il busto
  // procede a velocità costante, senza uno scatto a ogni cambio di piede.
  const settle = (v: number) => v * v * (2 - v);
  const travel = index === 0 ? settle(t) : index === count - 1 ? count - settle(1 - t) : beat;
  const x = (travel / count - 1) * dx;
  const y = (travel / count - 1) * dy - rise;

  function mark(n: number, side: number) {
    const across = side * (stance + .6);
    if (n <= 0) return { x: -dx + across, y: -dy };
    if (n >= count - 1) return { x: across, y: 0 };
    const position = (n + .5) / count - 1;
    return { x: dx * position, y: dy * position - side * .45 };
  }

  function feet(side: number) {
    const free = side === moving;
    const from = mark(free ? index - 1 : index, side);
    const to = free ? mark(index + 1, side) : from;
    const height = free ? lift : 0;
    return {
      shift: from.x + (to.x - from.x) * turn - x - side * (stance + .6),
      depth: from.y + (to.y - from.y) * turn - y,
      lift: height,
      hip: side * (3 - 2.4 * load),
      kneeOffset: side * .24 + height * (4.8 - 2.4 * turn),
      roll: height * (23 - 39 * turn),
    };
  }

  return {
    x, y, feet, stance, load, sinceFirstLanding: beat - .94,
    swing: Math.cos(beat * Math.PI) * load,
  };
}
