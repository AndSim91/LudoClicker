import { useOutlookTheme } from "../../../shared/useOutlookTheme";
import { ease, phase } from "../../people/sceneMotion";
import { useMomentTime } from "../useMomentTime";
import { Prize } from "./Prize";
import { Lighting, ReptileArena } from "./ReptileArena";
import { WinnerEntrance } from "./WinnerEntrance";
import { SAMPLE_PAIR, type ReptileWinners } from "./winners";

function Confetti({ time }: { time: number }) {
  if (time <= 3.43) return null;
  return Array.from({ length: 105 }, (_, i) => {
    const p = phase(3.43, 6.3, time - (i * 11 % 31) * .036);
    if (!p || p === 1) return null;
    const side = i % 2 ? 1 : -1;
    const x = 600 + side * (85 + i * 227 % 415) + 35 * Math.sin(13 * p + i);
    const y = 580 - (480 + i * 13 % 370) * 4 * p * (1 - p) + 226 * p;
    return <rect key={i} transform={`translate(${x} ${y}) rotate(${i + p * 520})`} width={2 + 5 * Math.abs(Math.sin(p * 8 + i))}
      height="3" fill={i % 3 ? "#ffc664" : "#8cffe1"} opacity={.9 * Math.sin(p * Math.PI)} />;
  });
}

export function ReptileArt({ duo, finished }: { duo?: ReptileWinners; finished: boolean }) {
  const outlook = useOutlookTheme();
  const time = useMomentTime(finished, outlook);
  if (outlook) return null;
  const pair = duo?.pair ?? SAMPLE_PAIR;
  const lit = ease(.03, 1.43, time);
  const zoom = 1 + .044 * ease(.24, 4.7, time);
  return (
    <svg className="moment-art reptile-art" viewBox="0 0 1200 750" aria-hidden="true">
      <Lighting />
      <g transform={`translate(600 290) scale(${zoom}) translate(-600 -290)`}>
        <ReptileArena time={time} lit={lit} />
        <WinnerEntrance time={time} side={-1} winner={pair[0]} />
        <WinnerEntrance time={time} side={1} winner={pair[1]} />
        <Prize time={time} logo={duo?.logo} />
        <Confetti time={time} />
      </g>
      <rect width="1200" height="750" fill="url(#rt-letter)" />
      <rect width="1200" height="750" fill="#021113" opacity={1 - lit} />
    </svg>
  );
}
