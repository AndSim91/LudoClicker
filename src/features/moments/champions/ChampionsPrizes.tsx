import { GymTrophy } from "../../people/GymTrophy";
import { ease, phase } from "../../people/sceneMotion";
import { Flare, Sparks } from "./PrizeLight";
import { PRIZES, type Prize, wave } from "./prizes";

function Ribbon({ prize, time }: { prize: Prize; time: number }) {
  const { side, color, start } = prize;
  const q = phase(start - .65, start + .94, time);
  if (!q || q === 1) return null;
  const point = (r: number, a: number) => {
    const arc = Math.sin(Math.PI * r);
    return `${95 + r * 248 + 135 * arc + 8 * Math.sin(a + 4 * Math.PI * r)} ${147 + 91 * r + arc * (267 + 15 * Math.cos(a + 5 * r))}`;
  };
  return (
    <g transform={`translate(640 0) scale(${side} 1)`} opacity={Math.sin(Math.PI * q)}>
      {[0, 2.08, 4.16].map(a => (
        <g key={a}>
          <path d={"M" + Array.from({ length: 28 }, (_, i) => point(Math.max(0, q - .015 * i), a)).join("L")}
            fill="none" stroke={a ? color : "#fff"} strokeWidth="2.5" opacity=".8" />
          <use href="#ca-star" transform={`translate(${point(q, a)}) scale(12)`} />
        </g>
      ))}
    </g>
  );
}

// I due premi restano spenti. Il pomolo emerge dalla sede e la luce segue l'emettitore.
function Hilt({ prize, time }: { prize: Prize; time: number }) {
  const { side, metal, color, start } = prize;
  const z = time - start;
  if (z <= 0) return null;
  const base = 640 + side * 299;
  const remaining = 1 - ease(0, 1.04, z);
  const x = base + side * 18 * remaining;
  const y = 538 + 131 * remaining;
  const angle = side * (.16 + .31 * remaining);
  const capX = x + 305 * Math.sin(angle), capY = y - 305 * Math.cos(angle);
  return (
    <g className="champions-hilt" opacity={ease(.11, .87, z)} fill={`url(#ca-${metal})`}>
      <ellipse cx={base} cy="562" rx="155" ry="27" opacity=".68" />
      <ellipse cx={base} cy="388" rx="105" ry="205" opacity=".3" />
      <svg x={base - 110} y="513" width="220" height="80" viewBox={`${base - 310} 0 220 80`} overflow="hidden">
        <image href="/assets/champions/stands.webp" width="880" height="80" />
      </svg>
      <g clipPath="url(#ca-hilts)">
        <g transform={`translate(${x} ${y}) rotate(${angle * 180 / Math.PI})`}>
          <ellipse cy="-150" rx="82" ry="211" opacity=".31" />
          <image href={`/assets/champions/${metal}.webp`} x="-40" y="-321" width="80" height="328" />
          <Flare x={-10} y={-296 + 282 * phase(.68, 1.58, z)} power={.32 * wave(.68, 1.58, z)} metal={metal} />
        </g>
      </g>
      <Flare x={capX} y={capY} power={.58 * wave(.39, 1.48, z)} metal={metal} />
      <Sparks x={capX} y={capY} progress={phase(.52, 1.64, z)} color={color} />
      <ellipse cx={base} cy="575" rx="133" ry="4" opacity={ease(.95, 1.65, z)} />
    </g>
  );
}

export function ChampionsPrizes({ time }: { time: number }) {
  const y = 563 + 106 * (1 - ease(.45, 2.38, time));
  const light = ease(.27, 1.52, time);
  return (
    <>
      {PRIZES.map(prize => <Ribbon key={prize.metal} prize={prize} time={time} />)}
      <ellipse cx="640" cy="320" rx="378" ry="358" fill="url(#ca-silver)" opacity={.55 * light} />
      <g clipPath="url(#ca-cup)">
        <g transform={`translate(640 ${y}) scale(14.5)`}><GymTrophy prize="champions" /></g>
        <use href="#ca-star" transform={`translate(557 ${y - 427}) scale(${9 + 7 * Math.sin(time * 4)})`} />
        <use href="#ca-star" transform={`translate(790 ${y - 426}) scale(${8 + 6 * Math.cos(time * 5)})`} />
        <use href="#ca-star" transform={`translate(685 ${y - 77}) scale(8)`} />
      </g>
      <rect width="1280" height="800" fill="#061427" opacity={.47 * (1 - light)} />
      <Flare x={640} y={550} power={1.17 * wave(1.68, 2.64, time)} />
      <Flare x={640} y={245} power={.8 * wave(1.74, 2.43, time)} />
      {PRIZES.map(prize => <Hilt key={prize.metal} prize={prize} time={time} />)}
    </>
  );
}
