import { memo } from "react";
import { ease, phase } from "../../people/sceneMotion";

const { sin, PI } = Math;
const lanes = Array.from({ length: 31 }, (_, i) => i / 30);

// Distribuzione fissa anche nelle repliche. Un solo tracciato per ogni getto.
function sparks(t: number) {
  let d = "";
  for (let i = 0; i < 80; i++) {
    const u = (t - 3.12 - 1.96 * ((i * 37) % 80) / 80) / 1.72;
    if (u <= 0 || u >= 1) continue;
    const x = 220 + sin(i * 2.1) * u * 122;
    const y = 386 - 4 * u * (1 - u) * (90 + (i * 73) % 231);
    d += `M${x.toFixed(1)} ${y.toFixed(1)}l${(4 * sin(i)).toFixed(1)} ${(11 * (1 - 2 * u)).toFixed(1)}`;
  }
  return d;
}

export const LightingDefs = memo(function LightingDefs() {
  return (
    <defs>
      <radialGradient id="lg-glow">
        <stop stopColor="var(--lg-hot)" />
        <stop offset=".46" stopColor="var(--lg-hot)" stopOpacity=".35" />
        <stop offset="1" stopColor="var(--lg-hot)" stopOpacity="0" />
      </radialGradient>
      <radialGradient id="lg-flare">
        <stop stopColor="#fffde2" />
        <stop offset=".5" stopColor="var(--lg-rim)" stopOpacity=".38" />
        <stop offset="1" stopColor="var(--lg-rim)" stopOpacity="0" />
      </radialGradient>
      <radialGradient id="lg-shadow">
        <stop stopColor="#000514" />
        <stop offset="1" stopColor="#000514" stopOpacity="0" />
      </radialGradient>
      <linearGradient id="lg-beam" x2="0" y2="1">
        <stop stopColor="#c6f6ff" stopOpacity=".26" />
        <stop offset="1" stopColor="#7aaeff" stopOpacity="0" />
      </linearGradient>
      <linearGradient id="lg-red" x2="0" y2="1">
        <stop stopColor="#671634" stopOpacity="0" />
        <stop offset=".52" stopColor="#c0143f" stopOpacity=".26" />
        <stop offset="1" stopColor="#ff5e3d" stopOpacity="0" />
      </linearGradient>
      <linearGradient id="lg-wings">
        <stop stopColor="#020817" />
        <stop offset=".38" stopColor="#010815" stopOpacity="0" />
        <stop offset=".62" stopColor="#010815" stopOpacity="0" />
        <stop offset="1" stopColor="#020817" />
      </linearGradient>
      <linearGradient id="lg-floor" x2="0" y2="1">
        <stop stopColor="#020917" stopOpacity="0" />
        <stop offset=".38" stopColor="#020d1d" stopOpacity=".85" />
        <stop offset="1" stopColor="#010819" />
      </linearGradient>
      <path id="lg-star" d="M0 -1Q.06 -.05 .76 0Q.06 .06 0 1Q-.06 .06 -.76 0Q-.06 -.06 0 -1" />
    </defs>
  );
});

export function ArenaLights({ t, secret }: { t: number; secret: boolean }) {
  const arrive = secret ? ease(2.16, 3.02, t) : ease(1.24, 2.44, t);
  const sweep = ease(.28, 2.35, t);
  const flash = Math.sin(PI * phase(secret ? 2.18 : 1.81, 3.54, t));
  const jets = sparks(t);
  return (
    <>
      {[-1, 1].map(side => (
        <g key={side} transform={`translate(640 0) scale(${side} 1)`}>
          {[0, 1].map(i => {
            const x = 215 + i * 244, y = 64 - i * 20;
            const dest = 375 + i * 146 + (-497 + i * 66) * sweep + 44 * sin(t * 1.5);
            return <path key={i} d={`M${x - 50} ${y}h90L${dest + 151} 515h-296Z`} fill="url(#lg-beam)" />;
          })}
          <g opacity={arrive}>
            {lanes.map(f => (
              <g key={f} transform={`translate(${120 + f * 471} ${351 + f * 412})`}
                opacity={ease(f * 1.23, f * 1.23 + .14, t - (secret ? 2.41 : .21))}>
                <ellipse rx="34" ry="17" fill="url(#lg-glow)" opacity=".68" />
                <ellipse rx={5 + 5 * f} ry={1.8 + f * 1.8} fill="var(--lg-rim)" />
              </g>
            ))}
          </g>
          {jets && <path d={jets} fill="none" stroke="var(--moment-accent)" strokeWidth="1.8" opacity=".8" />}
        </g>
      ))}
      <g opacity={arrive}>
        {secret && <rect width="1280" height="380" fill="url(#lg-red)" />}
        <ellipse cx="640" cy="332" rx="340" ry="350" fill="url(#lg-glow)" opacity={.68 + .21 * sin(2 * t)} />
        <ellipse cx="640" cy="333" rx="171" ry="153" fill="url(#lg-flare)" />
        <ellipse cx="640" cy="391" rx="161" ry="53" fill="url(#lg-flare)" />
        <ellipse cx="640" cy="485" rx="210" ry="164" fill="url(#lg-glow)" opacity=".41" />
      </g>
      {lanes.map((f, i) => {
        const flicker = (t + i * 1.37) % 3.5;
        if (flicker >= .18) return null;
        return <g key={i} opacity={sin(flicker / .18 * PI)}
          transform={`translate(${f * 1230 + 25} ${140 + i * 37 % 158})`}>
          <circle r="26" fill="url(#lg-flare)" opacity=".72" />
          <use href="#lg-star" transform="scale(14)" fill="#f3ffff" />
        </g>;
      })}
      {flash > 0 && <circle cx="640" cy="312" r={240 * (1 - (1 - phase(2, 3.54, t)) ** 2)}
        fill="none" stroke="var(--lg-rim)" strokeWidth="6" strokeDasharray="1 23" opacity={flash * .6} />}
    </>
  );
}

export function FinishLight({ t }: { t: number }) {
  const flash = sin(PI * phase(3.84, 4.65, t));
  const height = 94 + 183 * ease(3.69, 4.67, t);
  return (
    <>
      <g transform="translate(640 538)" opacity={flash * .75}>
        <ellipse rx="605" ry="11" fill="url(#lg-glow)" />
        <ellipse rx="240" ry="5" fill="url(#lg-flare)" />
        <use href="#lg-star" fill="#ffffec" transform="scale(44)" />
      </g>
      <g fill="var(--lg-rim)">
        {Array.from({ length: 62 }, (_, i) => {
          const q = phase(3.16 + (i % 9) * .22, 7.27 + i % 3 * .32, t);
          if (!q) return null;
          const x = (i * 491) % 1280 + 28 * sin(q * 9 + i);
          return <rect key={i} width={2 + i % 3} height={3 + i % 7} opacity={sin(q * PI) * .75}
            transform={`translate(${x} ${773 * q - 37}) rotate(${q * 680 + i * 7})`} />;
        })}
      </g>
      <rect y={800 - height} width="1280" height={height} fill="url(#lg-floor)" />
    </>
  );
}
