import { ease, phase } from "../../people/sceneMotion";
import { wave, type Guard } from "./ceremony";

function RisingStar({ time, guard }: { time: number; guard: Guard }) {
  const { side, row, launch, land, sourceX, sourceY, targetX, targetY } = guard;
  const t = phase(launch, land, time);
  if (t <= 0 || t >= 1) return null;
  function point(k: number) {
    const u = 1 - k;
    const cubic = (a: number, b: number, c: number, d: number) =>
      u ** 3 * a + 3 * u ** 2 * k * b + 3 * u * k ** 2 * c + k ** 3 * d;
    return [
      cubic(sourceX, sourceX + side * (16 + 8 * row), 640 + side * [176, 256, 309][row], targetX),
      cubic(sourceY, 128 - 14 * row, [-64, 34, 132][row], targetY),
    ];
  }
  const head = ease(0, 1, t), tail = ease(.19, 1, t);
  const trail = Array.from({ length: 13 }, (_, i) => point(tail + (head - tail) * i / 12));
  return (
    <g opacity={Math.min(1, t * 10, (1 - t) * 12)}>
      <polyline points={trail.join(" ")} fill="none" stroke="#ffe29e" strokeWidth="2" opacity=".8" />
      {trail.map(([x, y], i) => <circle key={i} cx={x + 11 * Math.sin(2 * i + time * 12)}
        cy={y + 13 * Math.cos(3 * i + time)} r="1.25" fill="#ffdd7d" />)}
      <g transform={`translate(${point(head)})`}>
        <circle r="53" fill="url(#ck-gold)" />
        <use href="#ck-flare" transform="scale(.43)" />
        <use href="#ck-star" transform={`rotate(${37 * t}) scale(2.6)`} fill="#fffbed" />
      </g>
    </g>
  );
}

const dial = (
  <g stroke="#ffdf94" fill="none">
    <circle r="88" strokeWidth="1.25" /><circle r="97" opacity=".55" />
    {Array.from({ length: 48 }, (_, i) => (
      <path key={i} d={i % 4 ? "M0 -94v3" : "M0 -94v10"} transform={`rotate(${7.5 * i})`} />
    ))}
  </g>
);

const rays = Array.from({ length: 60 }, (_, i) => (
  <path key={i} d={`M-1 -65L0 -${87 + i * 41 % 63}L1 -65Z`} transform={`rotate(${i * 6})`} />
));

export function CelestialSeal({ time, guards }: { time: number; guards: Guard[] }) {
  const bright = ease(3.35, 4.14, time);
  const flash = wave(3.74, 4.79, time);
  const seal = ease(3.93, 4.74, time);
  return (
    <>
      <g transform="translate(640 115)">
        <circle r="167" fill="url(#bow-red)" opacity={1 - bright} />
        <circle r="255" fill="url(#ck-gold)" opacity={bright * .75} />
        <g transform={`rotate(${time}) scale(${.81 + .31 * flash})`} opacity={.06 + .18 * flash} fill="#ffdf94">{rays}</g>
        <g opacity={.3 + .59 * bright}>{dial}</g>
        <circle r="73" fill="#101437" stroke="#face93" strokeWidth="2.5" />
        <circle cy="17" r="67" fill="url(#ck-ice)" opacity={.13 + .46 * seal} />
        <g transform={`rotate(${244 + 18 * time})`} opacity={1 - bright}>
          <circle r="74" fill="none" stroke="#ff6258" strokeWidth="4" strokeDasharray="99 248 118 0" />
          <use href="#ck-flare" transform={`translate(74 0) rotate(${-244 - 18 * time}) scale(.7)`} />
        </g>
        <circle r="74" fill="none" stroke="#ffdb83" strokeWidth="5" pathLength="1"
          transform="rotate(-90)" strokeDasharray={`${bright} 1`} />
        <g opacity={seal}>
          <circle r="65" fill="none" stroke="#ffeaac" strokeWidth="1.5" />
          <image href="/assets/orders/onde.webp" x="-49" y="-49" width="98" height="98" className="bow-emblem" />
        </g>
        <g opacity={flash}>
          <circle r="135" fill="url(#ck-sun)" />
          <use href="#ck-star" transform="scale(7.7)" fill="#fffada" />
        </g>
        <use href="#ck-flare" transform="translate(0 -73) scale(.7)" opacity={.25 + .75 * flash} />
      </g>
      {guards.map(g => {
        const light = ease(g.land - .19, g.land + .15, time);
        const spark = wave(g.land - .26, g.land + .42, time);
        return (
          <g key={g.x}>
            <g transform={`translate(${g.targetX} ${g.targetY})`}>
              <circle r={33 + 31 * spark} fill="url(#ck-gold)" opacity={.17 + .63 * light} />
              <circle r="3.5" fill="#293061" stroke="#fed389" strokeWidth="1.5" />
              <use href="#ck-star" fill="#fffdec" transform={`scale(${.65 + 1.3 * light + 2 * spark})`} />
            </g>
            <RisingStar guard={g} time={time} />
          </g>
        );
      })}
    </>
  );
}
