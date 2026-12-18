import { StadiumBackdrop } from "../../arena/VenueBackdrops";
import { memo } from "react";
import { AthleteFigure } from "../../people/AthleteFigure";
import { POSES } from "../../people/athletePoses";
import { ease, phase } from "../../people/sceneMotion";
import type { TeamPhoto } from "./teamPhoto";
import { GoldCup } from "./GoldCup";

const { sin, cos, PI } = Math;
const places = [
  { x: 246, y: 654, scale: 6.1, pose: POSES.foldArms() },
  { x: 469, y: 643, scale: 6.48, pose: POSES.result("win-v", 0, 1) },
  { x: 815, y: 641, scale: 6.52, pose: POSES.result("win-fist", 0, 1) },
  { x: 1034, y: 654, scale: 6.14, pose: POSES.standRelaxed() },
];

const teamColors = ["#1aa86b", "#fff9e6", "#ea3944"];

function Tricolore({ t }: { t: number }) {
  const fall = ease(.17, 1.91, t);
  const hem = Array.from({ length: 49 }, (_, i) => {
    const x = i * 15.75;
    return `${263 + x} ${-22 + 453 * fall + 10 * sin(x * .023 - 3 * t) * fall + 6 * sin(x * .057 + t)}`;
  }).join("L");
  return (
    <g>
      <defs>
        <pattern id="it-folds" width="109" height="440" patternUnits="userSpaceOnUse"
          patternTransform={`translate(${12 * sin(t * 3)} 0) skewX(${2 * cos(t * 3)})`}>
          <rect width="109" height="440" fill="url(#it-cloth)" />
        </pattern>
        <clipPath id="it-flag"><path d={`M${hem}V-40H263Z`} /></clipPath>
      </defs>
      <g clipPath="url(#it-flag)">
        {teamColors.map((fill, i) => <rect key={fill} x={263 + i * 252} width="253" height="450" fill={fill} />)}
        <rect x="263" width="756" height="450" fill="url(#it-folds)" />
        <path d={`M${hem}`} transform="translate(0 -5)" stroke="#fbd991" strokeWidth="5" fill="none" />
      </g>
      <g transform="translate(640 126)" opacity={ease(1.46, 2.35, t)}>
        <circle r="97" fill="#09182e" stroke="#ffd47a" strokeWidth="4" />
        <circle r="88" fill="#0e273b" stroke="#ffd47a" strokeWidth="1.3" />
        <image href="/assets/orders/onde.webp" x="-76" y="-76" width="152" height="152" />
      </g>
    </g>
  );
}

function Confetti({ t }: { t: number }) {
  return Array.from({ length: 112 }, (_, i) => {
    const q = phase(.89 + i * 37 % 112 * .0155, 4.49 - i % 11 * .074, t);
    if (!q || q === 1) return null;
    const x = i * 491 % 1280 + 28 * sin(q * 9 + i);
    return <rect key={i} width={3 + i % 5} height={4 + i % 8} opacity={.88 * sin(PI * q)}
      transform={`translate(${x} ${832 * q - 37}) rotate(${q * 680 + i * 28})`}
      fill={i % 3 === 0 ? "#ffd47a" : teamColors[Math.floor(x / 427)] ?? "#fff9e6"} />;
  });
}

// La ripresa resta identica dentro la foto, compresi luce, salti e coriandoli.
export const Podium = memo(function Podium({ t, uniforms, profiles }: { t: number } & Pick<TeamPhoto, "uniforms" | "profiles">) {
  const zoom = 1 - ease(.04, 2.45, t);
  return (
    <svg x="-640" y="-400" width="1280" height="800" viewBox="0 0 1280 800" overflow="hidden">
      <g transform={`translate(640 400) scale(${1 + 1.3 * zoom}) translate(-640 ${-400 - 48 * zoom})`}>
        <StadiumBackdrop />
        <Tricolore t={t} />
        {[-1, 1].map(side => {
          const x = 640 + 502 * side;
          const aim = 640 + side * (210 + 240 * cos(t * 1.9));
          return <path key={side} d={`M${x - 41} 42h81L${aim + 241} 680H${aim - 280}Z`} fill="url(#it-beam)" />;
        })}
        <ellipse cx="640" cy="391" rx="592" ry="474" fill="url(#it-glow)" opacity=".52" />
        <ellipse cx="640" cy="656" rx="541" ry="94" fill="#051222" stroke="#c69655" strokeWidth="6" />
        <ellipse cx="640" cy="646" rx="542" ry="89" fill="url(#it-stage)" stroke="#ffe0aa" strokeWidth="4" />
        {places.map(({ x, y, scale, pose }, i) => {
          const enter = ease(.48 + .09 * i, 1.71 + .1 * i, t);
          const side = i < 2 ? 1 : -1;
          const jump = i === 1 || i === 2 ? phase(1.76 + i * .22, 2.33 + i * .22, t) : 0;
          const height = 58 * 4 * jump * (1 - jump);
          return (
            <g key={x} transform={`translate(${x - side * 172 * (1 - enter)} ${y})`} opacity={enter}>
              <ellipse rx="128" ry="26" fill="url(#it-shadow)" opacity={1 - height / 110} />
              <g transform={`translate(0 ${-height}) scale(${scale * side} ${scale}) translate(0 -150)`}>
                <AthleteFigure x={0} facing={1} uniform={uniforms[i]} shape={pose}
                  gender={profiles?.[i]?.gender} hair={profiles?.[i]?.hair} />
              </g>
            </g>
          );
        })}
        <path d="M559 596H721L735 696H545Z" fill="#0c253a" stroke="#be9553" strokeWidth="3" />
        <rect x="557" y="596" width="166" height="8" fill="#ffd47a" />
        <image href="/assets/orders/onde.webp" x="606" y="614" width="68" height="68" />
        <GoldCup x={640} y={596} scale={9} t={t} />
        <Confetti t={t} />
      </g>
      <rect width="1280" height="800" fill="url(#it-vignette)" opacity=".76" />
    </svg>
  );
});
