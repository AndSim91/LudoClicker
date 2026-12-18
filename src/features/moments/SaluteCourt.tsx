import { CONSTELLATION_SIZE } from "../../content/constellation";
import { ease, phase, pulse } from "../people/sceneMotion";
import { useMomentTime } from "./useMomentTime";
import { CIRCLE_RADIUS, CONTACT, FLOOR_SCALE, MEET_Y, SALUTE_MS, type SaluteMember } from "./saluteFormation";
import { SaluteTeam } from "./SaluteTeam";

const paint = (
  <defs>
    <radialGradient id="salute-mat">
      <stop stopColor="#0d3659" /><stop offset=".54" stopColor="#24587a" />
      <stop offset=".87" stopColor="#092e52" /><stop offset="1" stopColor="#041932" />
    </radialGradient>
    <radialGradient id="salute-gold">
      <stop stopColor="#fffef0" /><stop offset=".13" stopColor="#fff3ba" stopOpacity=".93" />
      <stop offset=".39" stopColor="#ffba54" stopOpacity=".36" /><stop offset="1" stopColor="#ff9229" stopOpacity="0" />
    </radialGradient>
    <path id="salute-diamond" d="M0-1Q.07-.09 .78 0Q.07.09 0 1Q-.07.09-.78 0Q-.07-.09 0-1" />
  </defs>
);

const arena = (
  <g fill="none">
    <circle r="119" stroke="#181624" strokeWidth="5" fill="url(#salute-mat)" fillOpacity=".87" />
    <circle r="119" stroke="#e2bb72" strokeWidth="1.1" />
    <circle r="114" stroke="#88adc5" strokeWidth="2.4" strokeDasharray=".6 2.56" />
    <circle r="110" stroke="#e3c989" strokeWidth=".55" />
    <circle r="90" stroke="#0a233d" strokeWidth=".65" />
    <circle r="76" stroke="#7ab5cf" strokeWidth=".5" />
    <circle r="72" stroke="#a9d8e6" strokeWidth=".35" />
    <circle r={CIRCLE_RADIUS} stroke="#ffce72" strokeWidth="1.1" />
    <circle r={CIRCLE_RADIUS - 3} stroke="#ffe0a2" strokeWidth=".45" opacity=".8" />
    {Array.from({ length: CONSTELLATION_SIZE }, (_, i) => (
      <path key={i} transform={`rotate(${i * 360 / CONSTELLATION_SIZE})`} d="M0-110V-40" stroke="#072542" opacity=".58" strokeWidth=".55" />
    ))}
  </g>
);

function Inlay({ age }: { age: number }) {
  const ring = phase(.055, .65, age);
  const gold = ease(0, .28, age);
  return (
    <g transform={`scale(1 ${FLOOR_SCALE})`}>
      {arena}
      <g className="salute-inlay" transform="scale(.78)">
        <circle r="35" fill="#072240" stroke="#ffe0a2" strokeWidth=".7" />
        <image href="/assets/ordine-emblem.webp" x="-22" y="-30" width="44" height="60" opacity={.75 + .25 * gold} />
        <circle r="57" fill="url(#salute-gold)" opacity={.57 * pulse(.02, .16, .2, .62, age)} />
      </g>
      {ring > 0 && ring < 1 && <circle r={19 + 104 * ring} stroke="#fff1b1" fill="none" strokeWidth="2"
        opacity={Math.sin(Math.PI * ring)} />}
      {Array.from({ length: CONSTELLATION_SIZE }, (_, i) => {
        const t = age - .08 - .32 * Math.min(i, CONSTELLATION_SIZE - i) / 12;
        const power = ease(0, .16, t);
        return (
          <g key={i} className="salute-mark" transform={`rotate(${360 * i / CONSTELLATION_SIZE}) translate(0 -101)`}>
            <circle r="9" fill="url(#salute-gold)" opacity={.54 * power} />
            <use href="#salute-diamond" fill="#fff2b6" opacity={.27 + .73 * power}
              transform={`scale(${3.9 + pulse(0, .07, .08, .19, t) * 3})`} />
          </g>
        );
      })}
    </g>
  );
}

function LightBurst({ age }: { age: number }) {
  if (age < 0) return null;
  const flash = pulse(0, .075, .11, .59, age);
  const glow = ease(0, .095, age);
  const wave = phase(0, .61, age);
  return (
    <g className="salute-contact" transform={`translate(0 ${MEET_Y})`} style={{ mixBlendMode: "screen" }}>
      <ellipse rx={21 + 45 * flash} ry={23 + 43 * flash} fill="url(#salute-gold)" opacity={.59 * glow + .41 * flash} />
      <ellipse rx={43 + 89 * flash} ry={1.21 + 2.03 * flash} fill="url(#salute-gold)" opacity={glow} />
      <ellipse cy={-MEET_Y / 2} rx="3.6" ry="64" fill="url(#salute-gold)" opacity={.56 * flash} />
      <circle r={4 + 39 * wave} fill="none" stroke="#fff3b9" strokeWidth=".6" opacity={.85 * Math.sin(Math.PI * wave) ** 2} />
      {wave < 1 && Array.from({ length: 42 }, (_, i) => {
        const progress = phase(i % 5 * .013, .4 + i % 6 * .041, age);
        const angle = i * 2.4;
        const distance = 4 + (1 - (1 - progress) ** 2) * (15 + i * 13 % 34);
        const x = Math.cos(angle) * distance;
        const y = Math.sin(angle) * distance + progress ** 2 * 14;
        return (
          <use key={i} href="#salute-diamond" fill={i % 3 ? "#ffcf77" : "#b2f6ff"}
            transform={`translate(${x} ${y}) rotate(${angle * 180 / Math.PI}) scale(${1 + (i % 4) * .61} 1.24)`}
            opacity={Math.sin(Math.PI * progress)} />
        );
      })}
      <use href="#salute-diamond" fill="#fffbe7" transform={`scale(${(4 + 24 * flash) * glow})`} />
      <use href="#salute-diamond" fill="#ffefaf" transform={`rotate(45) scale(${(3 + 15 * flash) * glow})`} />
    </g>
  );
}

export function SaluteCourt({ team, finished }: { team: SaluteMember[]; finished: boolean }) {
  const time = useMomentTime(finished, false, SALUTE_MS, 16);
  return (
    <svg className="salute-court" viewBox="-150 -120 300 240" aria-hidden="true">
      {paint}
      <Inlay age={time - CONTACT} />
      <SaluteTeam team={team} time={time} />
      <LightBurst age={time - CONTACT} />
    </svg>
  );
}
