import { memo } from "react";
import { useOutlookTheme } from "../../../shared/useOutlookTheme";
import { GymTrophy } from "../../people/GymTrophy";
import { ease, phase, pulse } from "../../people/sceneMotion";
import { useMomentTime } from "../useMomentTime";
import { GoldCup } from "./GoldCup";
import { Podium } from "./Podium";
import { SAMPLE_PHOTO, type TeamPhoto } from "./teamPhoto";

const Light = memo(function Light() {
  return (
    <defs>
      <radialGradient id="it-glow">
        <stop stopColor="#ffe59e" /><stop offset="1" stopColor="#ffba52" stopOpacity="0" />
      </radialGradient>
      <radialGradient id="it-shadow">
        <stop stopColor="#010919" /><stop offset="1" stopColor="#010919" stopOpacity="0" />
      </radialGradient>
      <radialGradient id="it-vignette" r=".7">
        <stop offset=".48" stopColor="#020917" stopOpacity="0" /><stop offset="1" stopColor="#020917" />
      </radialGradient>
      <linearGradient id="it-cloth">
        <stop stopColor="#071228" stopOpacity=".36" /><stop offset=".49" stopColor="#071228" stopOpacity=".04" />
        <stop offset="1" stopColor="#071228" stopOpacity=".36" />
      </linearGradient>
      <linearGradient id="it-beam" x2="0" y2="1">
        <stop stopColor="#faffff" stopOpacity=".4" /><stop offset="1" stopColor="#ffd185" stopOpacity="0" />
      </linearGradient>
      <linearGradient id="it-stage" x2="0" y2="1">
        <stop stopColor="#233954" /><stop offset=".5" stopColor="#3e5463" /><stop offset="1" stopColor="#0c1731" />
      </linearGradient>
      <linearGradient id="it-floor" x2="0" y2="1">
        <stop stopColor="#020a1a" stopOpacity="0" /><stop offset=".36" stopColor="#031225" stopOpacity=".97" />
        <stop offset="1" stopColor="#020919" />
      </linearGradient>
      <path id="it-star" d="M0 -1Q.12 -.12 1 0Q.12 .12 0 1Q-.12 .12 -1 0Q-.12 -.12 0 -1" />
    </defs>
  );
});

function Showcase({ t }: { t: number }) {
  const place = ease(3.86, 5.25, t);
  const scatter = phase(5.14, 6.5, t);
  return (
    <>
      <g opacity={place}>
        <GoldCup x={942} y={521 - 159 * (1 - place)} scale={12.65} t={t} />
        {scatter > 0 && scatter < 1 && (
          <g transform="translate(942 514)" fill="#ffe2a1" opacity={1 - scatter}>
            {Array.from({ length: 34 }, (_, i) => <circle key={i} r={1 + i % 3}
              cx={Math.cos(i * 2.4) * scatter * 205} cy={-4 * scatter * (1 - scatter) * (45 + i * 31 % 101)} />)}
          </g>
        )}
      </g>
      <rect width="1280" height="800" fill="url(#it-vignette)" opacity=".56" />
      <rect y="510" width="1280" height="290" fill="url(#it-floor)" />
    </>
  );
}

export function NationalArt({ photo = SAMPLE_PHOTO, finished }: { photo?: TeamPhoto; finished: boolean }) {
  const outlook = useOutlookTheme();
  const t = useMomentTime(finished, outlook);
  if (outlook) return null;
  const close = ease(3.24, 4.79, t);
  return (
    <svg className="moment-art national-art" viewBox="0 0 1280 800" aria-hidden="true">
      <Light />
      <image href="/assets/national-showcase.webp" width="1280" height="800" />
      <g opacity=".4">
        {photo.schoolCup && <g transform="translate(783 521) scale(8)"><GymTrophy prize="school" /></g>}
        {photo.academyCup && <g transform="translate(1123 521) scale(8.5)"><GymTrophy prize="academy" /></g>}
      </g>
      <g className="national-photo" transform={`translate(${640 - 225 * close} ${400 - 105 * close}) rotate(${-4.64 * close}) scale(${1 - .548 * close})`}>
        <rect x="-665" y="-415" width="1342" height="949" fill="#080411" opacity=".58" />
        <rect x="-671" y="-432" width="1342" height="949" fill="#f7edd3" />
        <Podium t={Math.min(3.35, t)} uniforms={photo.uniforms} profiles={photo.profiles} />
        <text y="476" textAnchor="middle" fill="#3d3630" fontSize={Math.min(54, 1700 / photo.school.length)}
          fontFamily="var(--font-display)" fontWeight="700" letterSpacing="1.3">{photo.school}</text>
        <g opacity={ease(4.54, 4.82, t)}>
          <circle cy="-398" r="20" fill="#6e201e" stroke="#d6a168" strokeWidth="3" />
          <circle cx="-4" cy="-404" r="11" fill="#ef6d4e" />
        </g>
      </g>
      {close > 0 && <Showcase t={t} />}
      <rect width="1280" height="800" fill="#fff9e9" opacity={pulse(3.08, 3.24, 3.32, 3.76, t)} />
    </svg>
  );
}
