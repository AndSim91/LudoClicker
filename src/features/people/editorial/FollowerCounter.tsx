import { useLayoutEffect, useRef } from "react";
import { ambientMotionStopped } from "../../../shared/motion";

// Matrice 5 × 7. I cinque bit di ogni riga indicano i LED accesi da sinistra a destra.
const DIGITS = [
  [14, 17, 19, 21, 25, 17, 14],
  [4, 12, 4, 4, 4, 4, 14],
  [14, 17, 1, 2, 4, 8, 31],
  [30, 1, 1, 14, 1, 1, 30],
  [2, 6, 10, 18, 31, 2, 2],
  [31, 16, 16, 30, 1, 1, 30],
  [14, 16, 16, 30, 17, 17, 14],
  [31, 1, 2, 4, 8, 8, 8],
  [14, 17, 17, 14, 17, 17, 14],
  [14, 17, 17, 15, 1, 1, 14],
];

function pixels(value: number) {
  const digits = String(value);
  const pitch = Math.min(25, 133 / digits.length);
  const left = 114 - (digits.length * 6 - 1) * pitch / 12;
  let d = "";
  for (let i = 0; i < digits.length; i++) {
    DIGITS[Number(digits[i])].forEach((bits, y) => {
      for (let x = 0; x < 5; x++) {
        if (bits & (16 >> x)) d += `M${(i * 6 + x) * 4} ${y * 4}h3.33v3.33h-3.33Z`;
      }
    });
  }
  return { d, transform: `translate(${left} 7.4) scale(${pitch / 24} 1)` };
}

export function FollowerCounter({ followers }: { followers: number }) {
  const previous = useRef(followers);
  const heart = useRef<SVGGElement>(null);
  const display = useRef<SVGGElement>(null);
  const outgoing = useRef<SVGPathElement>(null);

  useLayoutEffect(() => {
    const from = previous.current;
    previous.current = followers;
    const screen = display.current!;
    if (followers <= from || !screen.animate || document.hidden || ambientMotionStopped() ||
      screen.closest(".is-idle, .is-paused, .is-offscreen")) return;

    // Il vecchio totale esce dall'alto. A riposo è visibile solo quello della partita.
    const old = pixels(from);
    outgoing.current!.setAttribute("d", old.d);
    outgoing.current!.setAttribute("transform", old.transform);
    const slide = screen.animate(
      [{ transform: "translateY(34px)" }, { transform: "translateY(0)" }],
      { delay: 55, duration: 370, fill: "backwards", easing: "cubic-bezier(.333, 1, .667, 1)" },
    );
    const beat = heart.current!.animate([
      { transform: "scale(1)" },
      { transform: "scale(1.22)", offset: 160 / 580 },
      { transform: "scale(1)", offset: 320 / 580 },
      { transform: "scale(1.09)", offset: 450 / 580 },
      { transform: "scale(1)" },
    ], 580);
    return () => {
      slide.cancel();
      beat.cancel();
    };
  }, [followers]);

  return (
    <g className="follower-counter" transform="translate(534 194)">
      <title>{followers}</title>
      <defs>
        <linearGradient id="rd-counter-shell" x2="0" y2="1">
          <stop stopColor="#7c9caf" />
          <stop offset=".12" stopColor="#294763" />
          <stop offset=".72" stopColor="#08152a" />
          <stop offset="1" stopColor="#254863" />
        </linearGradient>
        <linearGradient id="rd-counter-edge">
          <stop stopColor="#ce8fff" />
          <stop offset=".44" stopColor="#a8d7ff" />
          <stop offset="1" stopColor="#40ffde" />
        </linearGradient>
        <filter id="rd-counter-glow" x="-60%" y="-70%" width="220%" height="240%" colorInterpolationFilters="sRGB">
          <feGaussianBlur stdDeviation="3.1" />
          <feMerge><feMergeNode /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
        <pattern id="rd-counter-grid" width="4" height="4" patternUnits="userSpaceOnUse">
          <rect width="3.25" height="3.25" rx=".7" fill="#14293b" />
        </pattern>
        <clipPath id="rd-counter-window"><rect x="45" y="6" width="136" height="31" /></clipPath>
      </defs>
      <ellipse cx="95" cy="46" rx="100" ry="6" fill="#020819" opacity=".7" />
      <path d="M15 38H38V46H15ZM149 38H172V46H149Z" fill="#040b19" />
      <rect x="-4" y="1" width="191" height="43" rx="9" fill="#030a17" stroke="#050b1a" strokeWidth="3" />
      <rect width="188" height="42" rx="8" fill="url(#rd-counter-shell)" stroke="#82acbe" strokeWidth="1.7" />
      <rect x="4" y="4" width="180" height="34" rx="5" fill="#010a15" />
      <rect x="7" y="6" width="174" height="30" fill="url(#rd-counter-grid)" />
      <g transform="translate(25 21)">
        <g ref={heart} filter="url(#rd-counter-glow)">
          <path d="M-14 -9H-10V-13H-3V-9H3V-13H10V-9H14V1H10V5H6V9H2V13H-2V9H-6V5H-10V1H-14Z" fill="#ff416f" />
          <path d="M-10 -5V-9H-5" fill="none" stroke="#ffe0cf" strokeWidth="3.1" />
        </g>
      </g>
      <g clipPath="url(#rd-counter-window)">
        <g ref={display} fill="#b5fff6" stroke="#70ffec" strokeWidth=".28">
          <g transform="translate(0 -34)"><path ref={outgoing} /></g>
          <path {...pixels(followers)} />
        </g>
      </g>
      <path d="M16 42H171" fill="none" stroke="url(#rd-counter-edge)" strokeWidth="1.4" strokeLinecap="round" opacity=".84" />
      <path d="M6 4H158L111 11H5Z" fill="#b0e8ff" opacity=".08" />
    </g>
  );
}
