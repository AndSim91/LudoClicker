import { GymTrophy } from "../../people/GymTrophy";
import { phase } from "../../people/sceneMotion";

export function GoldCup({ x, y, scale, t }: { x: number; y: number; scale: number; t: number }) {
  const flash = Math.sin(Math.PI * (t < 3.5 ? phase(.19, 1.21, t) : phase(4.78, 5.74, t)));
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <ellipse cy="-16" rx="28" ry="30" fill="url(#it-glow)" opacity=".37" />
      <GymTrophy prize="national" />
      <g fill="#fffce7">
        <use href="#it-star" transform={`translate(-8.6 -29.3) scale(${2.6 + 1.6 * Math.sin(t * 4) + flash * 3})`} />
        <use href="#it-star" transform="translate(7 -20) scale(2.1)" />
        <g transform="translate(-8.6 -29.3)" opacity={flash}>
          <circle r="14" fill="url(#it-glow)" />
          <ellipse rx="17" ry=".35" fill="url(#it-glow)" />
        </g>
      </g>
    </g>
  );
}
