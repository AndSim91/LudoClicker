import { ReptileMedal } from "../../people/ReptileMedal";
import { ease } from "../../people/sceneMotion";

export function Prize({ time, logo }: { time: number; logo?: string }) {
  const drop = ease(1.58, 2.99, time);
  const swing = Math.sin((time - 2.94) * 5.7) * Math.exp(-1.3 * Math.max(0, time - 2.94));
  const y = 244 - 420 * (1 - drop) + 15 * swing * drop;
  return (
    <g transform={`rotate(${8 * swing} 600 -20) translate(600 ${y})`}>
      <ellipse rx="247" ry="242" fill="url(#rt-amber)" opacity={.5 + .25 * Math.sin(time * 2)} />
      <ReptileMedal logo={logo} shine={ease(3.92, 4.97, time)} />
      {[-1, 1].map(side => (
        <g key={side} transform={`scale(${side} 1)`} opacity={ease(2.97, 3.82, time)}>
          <path d="M-12 165Q189 125 156 -42" fill="none" stroke="url(#rt-gold)" strokeWidth="3" />
          {Array.from({ length: 12 }, (_, i) => (
            <path key={i} d="M0 -1Q20 -25 44 -15Q24 -2 0 -1M0 1Q20 21 38 14Q20 3 0 1"
              transform={`rotate(${78 + i * 7.72}) translate(0 -158) scale(-.75 .75)`}
              opacity={ease(2.62 + (11 - i) * .045, 3.08 + (11 - i) * .045, time)} fill="url(#rt-gold)" />
          ))}
        </g>
      ))}
    </g>
  );
}
