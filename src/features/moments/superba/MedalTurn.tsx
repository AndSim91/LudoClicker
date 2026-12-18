import { SUPERBA_EDITIONS } from "../../../content/superbaEditions";
import { ease, phase, pulse } from "../../people/sceneMotion";
import { Prize } from "../reptile/Prize";
import { medalLift, medalY, TURN_END, TURN_START } from "./medalMotion";

function Sparks({ time }: { time: number }) {
  if (time <= 2.39 || time >= 4.86) return null;
  return Array.from({ length: 96 }, (_, i) => {
    const p = phase(2.39, 4.35, time - .03 * (i % 18));
    if (p === 0 || p === 1) return null;
    const r = 66 + p * (212 + i * 53 % 315);
    const angle = i * 2.39 + .6 * p;
    const x = r * Math.cos(angle);
    const y = r * .68 * Math.sin(angle) + 91 * p * p;
    return (
      <path key={i} transform={`translate(${x} ${y}) rotate(${i * 11 + 190 * p})`} opacity={Math.sin(p * Math.PI)}
        d="M0-6L1-1L5 0L1 1L0 6L-1 1L-4 0L-1-1Z" fill={i % 3 ? "#fff5b4" : "#63efff"} />
    );
  });
}

function SuperbaMedal({ time }: { time: number }) {
  const shine = ease(3.21, 4.42, time);
  return (
    <>
      <circle r="182" fill="#011432" stroke="url(#sb-metal)" strokeWidth="3" />
      <circle r="173" stroke="#fddc84" strokeWidth="6" strokeDasharray="2.4 8.47" fill="none" transform={`rotate(${5 * time})`} />
      <circle r="163" fill="url(#sb-metal)" />
      <circle r="155" fill="#031e33" />
      <g clipPath="url(#sb-face)">
        <image className="superba-medal" href={SUPERBA_EDITIONS[0].logo} x="-164" y="-164" width="328" height="328" />
        <path d="M-62 180L49 -180H148L42 180Z" fill="#fff4c9" opacity=".5" transform={`translate(${-355 + shine * 690} 0)`} />
      </g>
      <circle r="150" fill="none" stroke="#fffae5" strokeWidth="2" />
      {[0, 90, 180, 270].map(angle => (
        <g key={angle} transform={`rotate(${angle}) translate(0 -182)`}>
          <path d="M0 -15L5 -2 13 0 4 3 0 14-4 3-13 0-5-3Z" fill="url(#sb-metal)" />
          <circle r="2.5" fill="#fff" />
        </g>
      ))}
    </>
  );
}

// Il fascio incontra il centro della medaglia quando questa è di taglio (2,49 s).
export function MedalTurn({ time }: { time: number }) {
  const turn = Math.PI * ease(TURN_START, TURN_END, time);
  const side = Math.cos(turn);
  const size = 1 + .1 * Math.sin(turn);
  const lift = medalLift(time);
  const flash = pulse(2.09, 2.46, 2.56, 3.24, time);
  return (
    <g transform={`translate(600 ${medalY(time)})`}>
      <ellipse rx={338 + 55 * flash} ry="296" fill="url(#sb-ice)" opacity={lift * .65} />
      <g transform={`scale(${Math.max(.018, Math.abs(side)) * size} ${size})`}>
        {side > 0 ? (
          <g transform="translate(-600 -244)"><Prize time={time + 5.25} /></g>
        ) : (
          <g transform={`scale(${1 - .24 * (1 - lift)})`}><SuperbaMedal time={time} /></g>
        )}
      </g>
      {flash > 0 && (
        <g opacity={flash}>
          <ellipse rx="293" ry="298" fill="url(#sb-gilt)" />
          <ellipse rx={21 + 110 * flash} ry="223" fill="url(#sb-flash)" />
          <ellipse rx="541" ry="10" fill="url(#sb-flash)" />
        </g>
      )}
      <Sparks time={time} />
    </g>
  );
}
