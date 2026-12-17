import { useOutlookTheme } from "../../../shared/useOutlookTheme";
import { ease, phase } from "../../people/sceneMotion";
import { useMomentTime } from "../useMomentTime";
import { CelestialSeal } from "./CelestialSeal";
import { AdvancingChampion, BowingLegend } from "./CeremonyAthletes";
import { ChroniclesDust, ChroniclesLight } from "./ChroniclesLight";
import { honorGuard, sample, wave, type ChroniclesChampion } from "./ceremony";

const singleGuard = honorGuard(false);
const pairGuard = honorGuard(true);

function FloorLight({ time, pair }: { time: number; pair: boolean }) {
  const power = ease(2.56, 4.41, time);
  return (
    <>
      <ellipse cx="640" cy="382" rx="900" ry="175" fill="url(#ck-ice)" opacity={.1 + .21 * power} />
      {[0, 1, 2].map(i => {
        const t = phase(3.21 + .25 * i, 4.69 + .43 * i, time);
        const r = 93 + 678 * t;
        return <ellipse key={i} cx="640" cy="525" rx={r} ry={r * .204} fill="none" stroke="#88eaff"
          strokeWidth="2" opacity={.65 * Math.sin(t * Math.PI)} />;
      })}
      <g transform={`translate(640 537) scale(${pair ? 1.53 : 1} 1)`} opacity={power}>
        <ellipse rx="248" ry="27" fill="url(#ck-ice)" opacity=".65" />
        <ellipse rx="174" ry="31" fill="none" stroke="#93fff2" strokeWidth="1.7" />
        <ellipse rx="184" ry="34" fill="none" stroke="#9ae0ff" />
        <use href="#ck-flare" transform="translate(0 31) scale(.66)" />
      </g>
    </>
  );
}

export function LegendsBow({ finished, champions }: { finished: boolean; champions?: ChroniclesChampion[] }) {
  const outlook = useOutlookTheme();
  const time = useMomentTime(finished, outlook);
  if (outlook) return null;
  const winners = champions?.length ? champions : sample;
  const pair = winners.length === 2;
  const guards = pair ? pairGuard : singleGuard;
  const enter = ease(.04, 1.57, time), finish = ease(3.5, 6.45, time);
  const zoom = 1 + .77 * (1 - enter) + .025 * finish;
  return (
    <svg className="moment-art legends-bow" viewBox="0 0 1280 800" aria-hidden="true">
      <ChroniclesLight />
      <defs>
        <radialGradient id="bow-red"><stop stopColor="#ff4338" /><stop offset="1" stopColor="#ff4338" stopOpacity="0" /></radialGradient>
      </defs>
      <image href="/assets/chronicles/dusk.webp" width="1280" height="800" />
      {[0, 1, 2].map(i => (
        <ellipse key={i} cx={390 + 350 * i + 137 * Math.sin(.62 * time + i)} cy={145 + 54 * Math.cos(.55 * time + i)}
          rx="470" ry="85" transform={`rotate(${-14 + 14 * i} 640 122)`} fill="url(#ck-ice)"
          opacity={.05 + .15 * ease(3.24, 4.67, time)} />
      ))}
      <g transform={`translate(640 390) scale(${zoom}) translate(-640 ${-390 + 94 * (1 - enter) + 7 * finish})`}>
        <image href="/assets/chronicles/court.webp" width="1280" height="800" />
        <FloorLight time={time} pair={pair} />
        <CelestialSeal time={time} guards={guards} />
        {guards.map(g => <BowingLegend key={g.x} guard={g} time={time} />)}
        {winners.map((champion, i) => <AdvancingChampion key={i} champion={champion} index={i} pair={pair} time={time} />)}
        <ellipse cx="640" cy="376" rx="477" ry="344" fill="url(#ck-sun)" opacity={.23 * wave(3.91, 4.49, time)} />
      </g>
      <ChroniclesDust time={time} />
      <rect width="1280" height="800" fill="url(#ck-vignette)" />
      <rect y="510" width="1280" height="290" fill="url(#ck-footer)" />
      <rect width="1280" height="800" fill="#020711" opacity={.81 * (1 - ease(-.11, .64, time))} />
    </svg>
  );
}
