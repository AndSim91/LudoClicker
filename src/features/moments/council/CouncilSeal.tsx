import { ease, phase, pulse } from "../../people/sceneMotion";

export function CouncilSeal({ t }: { t: number }) {
  const lit = ease(3.1, 3.78, t);
  const flash = pulse(3.16, 3.51, 3.6, 4.29, t);
  const hover = lit * (1.7 * Math.sin((t - 3.55) * 3.2) + 1);
  return (
    <g transform="translate(640 382)">
      <ellipse rx="159" ry="55" fill="#051c2d" stroke="url(#council-brass)" strokeWidth="2" />
      <ellipse rx="149" ry="51" fill="#06253b" stroke="#38d4ee" opacity={lit} />
      <ellipse rx="263" ry="104" fill="url(#council-aqua)" opacity={lit * .52 + flash * .4} />
      {[0, .34].map((delay) => {
        const progress = ease(3.32, 4.68, t - delay);
        return <ellipse key={delay} rx={56 + 350 * progress} ry={23 + 107 * progress} stroke="#b2ffff" fill="none"
          strokeWidth={4 - 3 * progress} opacity={Math.sin(progress * Math.PI) * .75} />;
      })}
      <ellipse cy="28" rx="120" ry="23" fill="url(#council-aqua)" opacity={lit} />
      <g transform={`translate(0 ${-12 * lit - hover}) scale(${.63 + lit * .37 + flash * .08})`}>
        <circle cy="-11" r="115" fill="url(#council-amber)" opacity={lit * .54 + flash * .35} />
        <image href="/assets/ordine-emblem.webp" x="-54" y="-90" width="108" height="140" opacity={.27 + .73 * lit} />
      </g>
      {Array.from({ length: 32 }, (_, i) => {
        const p = phase(3.34, 5.37, t - (i * 13 % 25) * .048);
        return (
          <circle key={i} cx={(i % 2 ? 1 : -1) * (21 + i * 57 % 128) * (.5 + p)}
            cy={26 - (60 + i * 17 % 124) * p} r={i % 3 ? 1.2 : 2}
            fill={i % 2 ? "#fcf6ad" : "#b5fbff"} opacity={Math.sin(Math.PI * p)} />
        );
      })}
      <ellipse rx="175" ry="54" fill="url(#council-amber)" opacity={flash * .7} />
    </g>
  );
}
