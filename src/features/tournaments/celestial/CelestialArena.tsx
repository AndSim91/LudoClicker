import { venueArt } from "../../arena/venueArt";
import { ChroniclesDust, ChroniclesLight } from "../../moments/chronicles/ChroniclesLight";
import { useMomentTime } from "../../moments/useMomentTime";
import { ease } from "../../people/sceneMotion";
import { DuelScene } from "./DuelScene";
import { camera, center, DURATION_MS, left, right } from "./sequence";

const rays = Array.from({ length: 146 }, (_, i) => (
  <path key={i} d={`M-1 -66L0 -${87 + i * 139 % 229}L${1 + i % 9} -65Z`}
    transform={`rotate(${i * 360 / 146})`} opacity={.02 + i % 8 * .013} />
));

const dial = Array.from({ length: 60 }, (_, i) => (
  <path key={i} d={i % 5 ? "M0 -97v-4" : "M0 -97v-12"} strokeWidth={i % 5 ? 1 : 2}
    transform={`rotate(${i * 6})`} />
));

function Eclipse({ time }: { time: number }) {
  const warmth = ease(3.64, 4.47, time);
  return (
    <g transform="translate(640 108) scale(.78)">
      <circle r="237" fill="url(#ck-gold)" opacity={warmth * .2} />
      <g transform={`rotate(${time * 2.4 + warmth * 26})`} fill="#fff2b0">{rays}</g>
      <g stroke="#ffdf94" fill="none" strokeWidth="1.3">
        <circle r="121" opacity=".45" /><circle r="104" /><circle r="96" opacity=".57" />
        <circle r="72" strokeWidth="2.4" /><circle r="69" />
        <g transform={`rotate(${time * 8.6})`} stroke="#fff5b8">{dial}</g>
      </g>
      {[0, 1, 2, 3, 4, 5].map(i => {
        const light = ease(.97 + i * .53, 1.34 + i * .54, time);
        return (
          <g key={i} transform={`rotate(${i * 60}) translate(111 0)`}>
            <path d="M-15 0 0 -7 15 0 0 7Z" fill="#23223e" stroke="#f9d393" strokeWidth="2" />
            <ellipse rx="36" ry="23" fill="url(#ck-gold)" opacity={.32 + .52 * light} />
            <use href="#ck-star" fill="#fff7dd" transform={`scale(${.75 + light})`} />
          </g>
        );
      })}
      <circle r="66" fill="#101c3b" stroke="#fff3b1" strokeWidth="3" />
      <circle r="56" fill="none" stroke="#e6bf78" opacity=".44" />
      <circle r="76" fill="url(#ck-ice)" opacity={.19 + .27 * warmth} />
      <image href="/assets/orders/onde.webp" width="84" height="84" x="-42" y="-42" className="celestial-emblem" />
      <use href="#ck-flare" transform="translate(0 -67) scale(.53)" opacity={.35 + warmth * .42} />
      <use href="#ck-flare" transform="translate(0 65) scale(.6)" opacity={.4 + warmth * .17} />
    </g>
  );
}

export function CelestialArena({ durationMs, hidden }: { durationMs: number; hidden: boolean }) {
  const speed = DURATION_MS / durationMs;
  const time = useMomentTime(false, hidden, durationMs) * speed;
  if (hidden) return null;
  const { front, back } = camera(time);
  return (
    <svg className="celestial-arena" viewBox="0 0 1280 800" aria-hidden="true">
      <ChroniclesLight />
      <g transform={back}>
        <image href={venueArt.celestialHall} width="1280" height="800" />
        <ellipse cx="640" cy="305" rx="411" ry="110" fill="url(#ck-sun)" opacity={.08 + .25 * ease(3.64, 4.47, time)} />
        <DuelScene duel={left} x={145} time={time} speed={speed} />
        <DuelScene duel={right} x={1135} time={time} speed={speed} />
      </g>
      <Eclipse time={time} />
      <ChroniclesDust time={time} />
      <g transform={front}>
        <image href={venueArt.celestialFloor} y="403" width="1280" height="272" />
        <DuelScene duel={center} x={640} time={time} speed={speed} />
      </g>
      <rect width="1280" height="800" fill="url(#ck-vignette)" />
      <rect y="551" width="1280" height="192" fill="url(#ck-footer)" />
      <rect y="743" width="1280" height="57" fill="#030818" />
      <g transform="translate(640 646)" fill="#fff4bf">
        {[-1, 1].map(side => (
          <g key={side} transform={`scale(${side} 1) translate(215 0)`}>
            <ellipse cx="84" rx="131" ry="1.2" fill="url(#ck-gold)" />
            <use href="#ck-star" />
          </g>
        ))}
      </g>
    </svg>
  );
}
