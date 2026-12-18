import { memo, useId } from "react";
import { GAME_CONFIG } from "../../game/config";
import { POSES } from "../people/athletePoses";
import { PresentationFigure } from "../people/PresentationFigure";
import type { MemberProfile } from "../people/memberProfile";
import { ease, phase } from "../people/sceneMotion";
import { ConvocationHall } from "./ConvocationHall";
import { useConvocation } from "./useConvocation";

const places = Array.from({ length: GAME_CONFIG.chroniclesTeamSize }, (_, index) => {
  const side = index % 2 ? 1 : -1;
  const row = Math.floor(index / 2);
  const angle = -Math.PI / 2 + side * (.29 + row * .506);
  return {
    side, x: 640 + side * [216, 363, 501][row], y: [439, 466, 490][row],
    size: [2.6, 3, 3.54][row], dx: 640 + 251 * Math.cos(angle), dy: 265 + 251 * Math.sin(angle),
  };
});

const Hall = memo(ConvocationHall);
const Place = memo(function Place({ index, profile, time, prefix }: {
  index: number; profile?: MemberProfile; time: number; prefix: string;
}) {
  const { side, x, y, size, dx, dy } = places[index];
  const color = profile?.saber ?? "#809ebd";
  const id = `${prefix}-place-${index}`;
  const light = ease(.01, .5, time);
  const flash = Math.sin(Math.PI * phase(0, 1.15, time));
  const track = (p: number) => ({
    x: x - side * 18 * (1 - p), y: y - 39 * (1 - p), size: size * (.77 + .23 * p),
  });
  const step = POSES.walkForward(time / .84, track, 2, side > 0 ? -1 : 1, 8);
  const journey = ease(.13, 1.08, time);
  const arc = Math.sin(Math.PI * journey);
  function spark(p: number) {
    const bend = Math.sin(Math.PI * p);
    return [
      x + side * 14 * size * (1 - p) + (dx - x) * p + side * 54 * bend,
      y + (dy - y) * p - 92 * bend,
    ];
  }
  const [starX, starY] = spark(journey);
  const glow = `url(#${id}-glow)`;
  return (
    <g className={profile ? "is-present" : undefined} data-athlete={profile?.id} color={color}>
      <radialGradient id={`${id}-glow`}>
        <stop stopColor={color}/><stop offset="1" stopColor={color} stopOpacity="0" />
      </radialGradient>
      <g transform={`translate(${x} ${y}) scale(${size})`}>
        <ellipse rx="38" ry="13" fill={glow} opacity={.12 + light * .42} />
        <ellipse rx="22" ry="4.8" fill="#07122c" stroke={light > .4 ? color : "#829bb8"} strokeWidth=".75" />
        <ellipse rx="20" ry="3.9" fill="none" stroke="#fff9b95c" strokeWidth=".35" />
        <use href={`#${prefix}-star`} transform="scale(.25)" fill="#bfd9ef" opacity={1 - light} />
        {flash > .001 && <ellipse cy="-23" rx="24" ry="63" opacity={flash * .56} fill={glow} />}
      </g>
      {profile && time >= 0 && (
        <g transform={`translate(${step.x} ${step.y}) scale(${step.size * side} ${step.size})`} opacity={ease(0, .28, time)}>
          <ellipse cy="-34" rx="36" ry="55" fill={glow} opacity=".26" />
          <ellipse rx="19" ry="2.4" fill="#030716ab" />
          <use href={`#${id}`} transform="scale(1 -.5)" opacity=".16" />
          <g id={id} transform="translate(0 -150)">
            <PresentationFigure profile={profile} step={step} lift={ease(.38, 1.15, time)} light={ease(.87, 1.36, time)} />
          </g>
        </g>
      )}
      <g transform={`translate(${dx} ${dy})`}>
        <circle r="14" fill="#06132b" stroke="#c89653" strokeWidth="1.6" />
        <circle r="10" fill="none" stroke="#cda967" />
        <use href={`#${prefix}-star`} transform="scale(.46)" fill="#919abc" />
        <g opacity={ease(.84, 1.09, time)}>
          <circle r={55 + 40 * Math.sin(Math.PI * phase(.78, 1.67, time))} fill={glow} />
          <use href={`#${prefix}-star`} className="convocation-star" fill="#fff8d8" />
        </g>
      </g>
      {journey > 0 && journey < 1 && (
        <g>
          <polyline points={Array.from({ length: 14 }, (_, i) => spark(Math.max(0, journey - i * .017)).join(",")).join(" ")}
            fill="none" stroke={color} strokeWidth="2.6" strokeLinecap="round" opacity={arc} />
          <circle cx={starX} cy={starY} r="46" fill={glow} />
          <use href={`#${prefix}-star`} x={starX} y={starY} fill="white" />
        </g>
      )}
    </g>
  );
});

export function ChroniclesGate({ team }: { team: MemberProfile[] }) {
  const prefix = useId();
  const times = useConvocation(team.map(profile => profile.id));
  const open = team.length === places.length && times.every(t => t >= 1.07);
  return (
    <svg className="chronicles-gate" viewBox="0 0 1280 554" aria-hidden="true">
      <Hall open={open} prefix={prefix} />
      {places.map((_, i) => <Place key={i} prefix={prefix} index={i} profile={team[i]} time={times[i] ?? 0} />)}
    </svg>
  );
}
