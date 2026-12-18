import { flushSync } from "react-dom";

// Ogni ripresa ha una pagina isolata. I fotogrammi non dipendono dalla velocità del PC.
export function clock(gym) {
  let time = 0,
    seq = 0,
    frames = new Map();
  const timers = new Map(),
    origins = new WeakMap();
  const now = () => 100000 + time;
  Object.defineProperty(performance, "now", { value: now });
  Date.now = () => 1780000000000 + time;
  window.requestAnimationFrame = (fn) => {
    frames.set(++seq, fn);
    return seq;
  };
  window.cancelAnimationFrame = (id) => frames.delete(id);
  if (gym) {
    window.setTimeout = (fn, ms, ...args) => {
      timers.set(++seq, { fn: () => fn(...args), at: time + (ms || 0) });
      return seq;
    };
    window.clearTimeout = (id) => timers.delete(id);
  }
  function seek() {
    for (const a of document.getAnimations()) {
      if (!origins.has(a)) {
        a.pause();
        origins.set(a, time);
      }
      a.currentTime = time - origins.get(a);
    }
  }
  function advance(t, onTick) {
    time = t;
    seek();
    for (const [id, timer] of timers)
      if (timer.at <= t) {
        timers.delete(id);
        flushSync(timer.fn);
      }
    if (onTick) onTick(t);
    const queue = frames;
    frames = new Map();
    flushSync(() => {
      for (const fn of queue.values()) fn(now());
    });
    seek();
  }
  return {
    seek,
    go(t, onTick) {
      while (time < t - 100) advance(time + 40, onTick);
      advance(t, onTick);
    },
    sparring() {
      while (
        time < 32000 &&
        !document.querySelector(".gym-stage .gym-pair")?.classList.contains("is-sparring")
      )
        advance(time + 40);
      if (time >= 32000) throw Error("Duello in palestra non avviato");
      return time;
    },
  };
}
