import { useOutlookTheme } from "../../../shared/useOutlookTheme";
import { ease, phase } from "../../people/sceneMotion";
import { useMomentTime } from "../useMomentTime";
import { ChroniclesGate } from "./ChroniclesGate";
import { ChroniclesHall } from "./ChroniclesHall";
import { ChroniclesDust, ChroniclesLight } from "./ChroniclesLight";

function Light({ time, open }: { time: number; open: number }) {
  const flash = Math.sin(Math.PI * phase(2.85, 3.8, time));
  return (
    <>
      {open > 0 && (
        <g transform={`translate(640 0) scale(${open} 1)`} fill="url(#ck-rays)" opacity={open}>
          {Array.from({ length: 19 }, (_, i) => {
            const x = i * 83 % 232 - 116;
            return <path key={i} d={`M${x} 398L${x * 6 - 24} 731h77Z`} opacity={.3 + .28 * Math.sin(i + time)} />;
          })}
          <ellipse cy="530" rx="355" ry="63" fill="url(#ck-gold)" opacity=".4" />
          <use href="#ck-flare" y="533" opacity=".6" />
        </g>
      )}
      {[346, 934].map(x => (
        <g key={x} transform={`translate(${x} 323)`}>
          <ellipse rx="69" ry="86" fill="url(#ck-ice)" opacity={.57 + .22 * Math.sin(3 * time + x)} />
          <use href="#ck-star" transform="scale(1.7)" fill="#fff" />
        </g>
      ))}
      {flash > .001 && (
        <g opacity={flash}>
          <ellipse cx="640" cy="324" rx="585" ry="545" fill="url(#ck-sun)" />
          <use href="#ck-flare" transform="translate(640 340) scale(1.5)" />
        </g>
      )}
    </>
  );
}

export function ChroniclesArt({ finished }: { finished: boolean }) {
  const outlook = useOutlookTheme();
  const time = useMomentTime(finished, outlook);
  if (outlook) return null;
  const open = ease(2.71, 4.53, time);
  const pull = ease(1.59, 3.58, time);
  const push = ease(3.39, 6.42, time);
  const zoom = 1.3 + .61 * ease(.08, 1.81, time) - .91 * pull + .033 * push;
  return (
    <svg className="moment-art moment-chronicles" viewBox="0 0 1280 800" aria-hidden="true">
      <ChroniclesLight />
      <g transform={`translate(640 400) scale(${zoom}) translate(-640 ${-310 - 90 * pull + 12 * push})`}>
        <image href="/assets/chronicles/temple.webp" width="1280" height="800" />
        <ChroniclesHall time={time} />
        <ChroniclesGate time={time} open={open} />
        <Light time={time} open={open} />
      </g>
      <ChroniclesDust time={time} />
      <rect width="1280" height="800" fill="url(#ck-vignette)" />
      <rect y="462" width="1280" height="338" fill="url(#ck-footer)" opacity={.19 + .81 * ease(4.13, 4.94, time)} />
      <rect width="1280" height="800" fill="#020711" opacity={.76 * (1 - ease(-.15, .59, time))} />
    </svg>
  );
}
