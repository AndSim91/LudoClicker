import { memo } from "react";
import { PRIZES, type Prize } from "./prizes";

export const Lighting = memo(function Lighting() {
  return (
    <defs>
      {[...PRIZES, { metal: "silver", color: "#d1eaff" }].map(({ metal, color }) => (
        <radialGradient id={`ca-${metal}`} key={metal}>
          <stop stopColor={color} /><stop offset="1" stopColor={color} stopOpacity="0" />
        </radialGradient>
      ))}
      {PRIZES.map(({ metal, color }) => (
        <linearGradient id={`ca-beam-${metal}`} key={metal} x2="0" y2="1">
          <stop stopColor={color} stopOpacity=".43" /><stop offset="1" stopColor={color} stopOpacity="0" />
        </linearGradient>
      ))}
      <radialGradient id="ca-shadow" r=".7">
        <stop offset=".47" stopColor="#02091b" stopOpacity="0" />
        <stop offset="1" stopColor="#02091b" stopOpacity=".88" />
      </radialGradient>
      <linearGradient id="ca-floor" x2="0" y2="1">
        <stop stopColor="#02112a" stopOpacity="0" /><stop offset=".18" stopColor="#02112a" stopOpacity=".85" />
        <stop offset="1" stopColor="#020916" />
      </linearGradient>
      <path id="ca-star" d="M0 -1Q.06 -.05 .76 0Q.06 .06 0 1Q-.06 .06 -.76 0Q-.06 -.06 0 -1" fill="#fff" />
      <clipPath id="ca-cup"><rect x="400" width="480" height="567" /></clipPath>
      <clipPath id="ca-hilts"><rect width="1280" height="538" /></clipPath>
    </defs>
  );
});

export function Flare({ x, y, power, metal = "silver" }: {
  x: number; y: number; power: number; metal?: Prize["metal"] | "silver";
}) {
  if (power < .01) return null;
  return (
    <g transform={`translate(${x} ${y}) scale(${power})`} opacity={Math.min(1, power * 2)} fill={`url(#ca-${metal})`}>
      <circle r="82" /><ellipse rx="255" ry="7" />
      <use href="#ca-star" transform="scale(45 32)" />
    </g>
  );
}

export function Sparks({ x, y, progress, color }: { x: number; y: number; progress: number; color: string }) {
  if (!progress || progress === 1) return null;
  return (
    <g transform={`translate(${x} ${y + 84 * progress ** 2}) scale(${Math.sqrt(progress)})`}
      stroke={color} strokeWidth="3" opacity={1 - progress}>
      {Array.from({ length: 28 }, (_, i) => {
        const radius = 30 + i * 41 % 98;
        return <path key={i} transform={`rotate(${i * 137})`} d={`M${radius} 0h${4 + i % 9}`} />;
      })}
    </g>
  );
}
