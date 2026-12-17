import { useOutlookTheme } from "../../../shared/useOutlookTheme";
import { ease, phase } from "../../people/sceneMotion";
import { useMomentTime } from "../useMomentTime";
import { ChroniclesGate } from "./ChroniclesGate";
import { ChroniclesHall } from "./ChroniclesHall";

const lighting = (
  <defs>
    <clipPath id="ck-arch"><path d="M391 543V328a249 249 0 0 1 498 0v215Z" /></clipPath>
    <filter id="ck-silhouette" colorInterpolationFilters="sRGB">
      <feColorMatrix values=".16 0 0 0 .025  0 .16 0 0 .03  0 0 .16 0 .105  0 0 0 1 0" />
    </filter>
    <linearGradient id="ck-shadow" x2="0" y2="1">
      <stop stopColor="#180f27" stopOpacity=".72" /><stop offset="1" stopColor="#180f27" stopOpacity="0" />
    </linearGradient>
    <linearGradient id="ck-rays" x2="0" y2="1">
      <stop stopColor="#ffe8a7" stopOpacity=".25" /><stop offset="1" stopColor="#ffdc98" stopOpacity="0" />
    </linearGradient>
    <linearGradient id="ck-footer" x2="0" y2="1">
      <stop stopColor="#040e23" stopOpacity="0" /><stop offset=".27" stopColor="#060e25" stopOpacity=".35" />
      <stop offset=".56" stopColor="#020a19" stopOpacity=".91" /><stop offset="1" stopColor="#030818" />
    </linearGradient>
    <radialGradient id="ck-vignette" r=".69">
      <stop offset=".33" stopColor="#010617" stopOpacity="0" /><stop offset="1" stopColor="#010714" stopOpacity=".76" />
    </radialGradient>
    {[["gold", "#ffae34"], ["sun", "#fff6be"], ["ice", "#42dfff"]].map(([id, color]) => (
      <radialGradient id={`ck-${id}`} key={id}>
        <stop stopColor={color} /><stop offset=".5" stopColor={color} stopOpacity=".28" />
        <stop offset="1" stopColor={color} stopOpacity="0" />
      </radialGradient>
    ))}
    <path id="ck-star" d="M0 -8Q.5 -.5 6 0Q.5 .5 0 8Q-.5 .5 -6 0Q-.5 -.5 0 -8" />
    <g id="ck-flare" fill="url(#ck-sun)">
      <ellipse rx="330" ry="6" /><ellipse rx="51" ry="72" />
      <use href="#ck-star" transform="scale(3.5)" fill="#fffdf3" />
    </g>
  </defs>
);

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

function Dust({ time }: { time: number }) {
  return Array.from({ length: 104 }, (_, i) => {
    const x = i * 337 % 1280 + 29 * Math.sin(i + time * .71);
    const y = (i * 193 % 762 + 762 - (19 + i % 27) * time) % 762;
    return <use key={i} href="#ck-star" transform={`translate(${x} ${y}) scale(${i % 6 ? .43 : 1})`}
      fill={i % 2 ? "#ffe09e" : "#a6eaff"} opacity={.46 + .44 * Math.sin(i + 3.16 * time)} />;
  });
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
      {lighting}
      <g transform={`translate(640 400) scale(${zoom}) translate(-640 ${-310 - 90 * pull + 12 * push})`}>
        <image href="/assets/chronicles/temple.webp" width="1280" height="800" />
        <ChroniclesHall time={time} />
        <ChroniclesGate time={time} open={open} />
        <Light time={time} open={open} />
      </g>
      <Dust time={time} />
      <rect width="1280" height="800" fill="url(#ck-vignette)" />
      <rect y="462" width="1280" height="338" fill="url(#ck-footer)" opacity={.19 + .81 * ease(4.13, 4.94, time)} />
      <rect width="1280" height="800" fill="#020711" opacity={.76 * (1 - ease(-.15, .59, time))} />
    </svg>
  );
}
