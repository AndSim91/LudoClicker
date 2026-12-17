import { ease, phase, pulse, type OfficeLayers } from "./officeMotion";
import type { ShowFrame } from "../DemoBout";

export const SOCIAL_CYCLE = 12;
export const REACTIONS = 6;
const tau = Math.PI * 2;

function zoom(x: number, y: number, size: number) {
  return `translate(${x} ${y}) scale(${size}) translate(${-x} ${-y})`;
}

// I nuovi oggetti entrano solo all'apertura, poi restano alla scrivania.
function setupStudio({ move, alpha }: OfficeLayers, elapsed: number) {
  const away = ease(1.1, 1.65, elapsed);
  alpha("stationery", 1 - away);
  move("stationery", `translate(0 ${29 * away})`);
  alpha("studio-light", ease(1.05, 2.1, elapsed));
  alpha("headset", ease(1.15, 1.78, elapsed));
  const drop = -12 * (1 - ease(1.1, 1.82, elapsed)) + 0.35 * pulse(1.68, 1.84, 1.87, 2.1, elapsed);
  move("headset", `translate(0 ${drop})`);
  alpha("camera", ease(1.82, 2.14, elapsed));
  move("camera", `translate(0 ${13 * (1 - ease(1.75, 2.12, elapsed))})`);
  const stand = ease(1.24, 1.98, elapsed);
  const lift = ease(1.57, 2.22, elapsed) + 0.036 * pulse(1.96, 2.23, 2.23, 2.49, elapsed);
  alpha("stand", stand);
  move("stand", `translate(0 ${18 * (1 - stand)})`);
  move("mast", zoom(788, 232, 0.08 + 0.92 * lift));
  move("phone", zoom(0, 0, 0.7 + 0.3 * ease(1.85, 2.4, elapsed)));
  const video = ease(1.77, 2.36, elapsed);
  move("video", `translate(0 ${118 * (1 - video)})`);
  alpha("video", Math.min(1, 2.1 * video));
}

function reactions({ move, alpha }: OfficeLayers, t: number) {
  for (let i = 0; i < REACTIONS; i++) {
    const p = phase(7.39 + 0.51 * i, 9.28 + 0.51 * i, t);
    const name = "like-" + i;
    alpha(name, pulse(0, 0.14, 0.71, 1, p));
    if (p === 0 || p === 1) continue;
    const x = 811 + (51 + 12 * (i % 3)) * Math.sin(Math.PI * 0.76 * p) + p * (29 + 9 * (i % 2)) + 9 * Math.sin(8 * p + i);
    const y = 167 - 134 * p - 19 * p * (i % 2);
    const scale = (0.57 + (i % 3) * 0.22) * ease(0, 0.15, p) * (1 - 0.18 * ease(0.78, 1, p));
    move(name, `translate(${x} ${y}) rotate(${8 * Math.sin(tau * p + i)}) scale(${scale})`);
  }
}

export function bindSocialStudio(layers: OfficeLayers, showFrame: ShowFrame) {
  const { move, alpha, set } = layers;
  let ready = false;
  return (elapsed: number, t: number) => {
    if (!ready || elapsed < 2.5) {
      setupStudio(layers, elapsed);
      ready = elapsed >= 2.5;
    }
    alpha("record", 0.58 + 0.42 * Math.cos((2 * tau * t) / 3));
    alpha("rim-lit", ease(2.07, 2.38, elapsed) * (0.95 + 0.05 * Math.cos((t * tau) / 3)));
    alpha("rec", 0.65 + 0.35 * Math.sin(tau * t));
    const progress = phase(2.16, 6.25, t) * (1 - ease(10.27, 10.92, t));
    move("scrub", `translate(${36 + 116 * progress} 0)`);
    move("post-button", zoom(178, 108, 1 + 0.12 * pulse(5.95, 6.17, 6.25, 6.51, t)));
    const published = pulse(7.23, 7.48, 10.95, 11.38, t);
    alpha("published", published);
    move("published", `translate(0 ${10 * (1 - published)})`);
    const reel = pulse(7.2, 7.43, 11.44, 11.95, t);
    alpha("posted", reel);
    move("posted", `translate(0 ${(t < 10 ? 60 : -60) * (1 - reel)})`);
    alpha("phone-logo", 1 - reel);
    set("loading", "width", 42 * pulse(2.3, 7.27, 10.9, 11.32, t));
    set("length", "stroke-dasharray", 49 * phase(7.3, 11.8, t) + " 100");
    alpha("reel-flash", 0.93 * pulse(7.19, 7.38, 7.41, 7.83, t));
    move("tiny-heart", `translate(20 46) scale(${0.54 + 0.14 * Math.sin(16 * t)})`);
    reactions(layers, t);
    if (elapsed >= 1.77) showFrame(t + 1.24);
  };
}
