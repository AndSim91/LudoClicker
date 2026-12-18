import type { CthulhuLineup } from "./cthulhuLineup";
import { LIGHT_LENGTH } from "../people/athleteEquipment";

export function Thread({ x, y, saber }: { x: number; y: number; saber: string }) {
  const arc = `M${x} ${y}Q${x * .9} 254 0 295`;
  return (
    <g stroke={saber} style={{ color: saber }}>
      <circle cx={x} cy={y} r="5" fill="white" />
      <path d={arc} pathLength="1" strokeWidth="8" opacity=".34" />
      <path d={arc} pathLength="1" strokeWidth="2.5" />
    </g>
  );
}

function Threads({ team }: { team: CthulhuLineup }) {
  return (
    <g className="abyss-threads">
      {team.map(({ profile, guard, x, y, scale, side }) => {
        const { angle, hand, kind } = guard.lights[0];
        const rad = angle * Math.PI / 180;
        const tipX = hand[0] + LIGHT_LENGTH[kind] * Math.sin(rad);
        const tipY = hand[1] - LIGHT_LENGTH[kind] * Math.cos(rad);
        return <Thread key={profile.id} saber={profile.saber} x={x - side * tipX * scale} y={y + (tipY - 150) * scale} />;
      })}
    </g>
  );
}

function Shield({ team }: { team: CthulhuLineup }) {
  return (
    <g className="abyss-ward" stroke="#ffe199">
      <path d="M0-75 64-37V37L0 75-64 37V-37Z" strokeWidth="2.5" fill="#052839" fillOpacity=".87" />
      <circle r="60" stroke="#acffed" />
      <circle className="abyss-orbit" r="52" strokeDasharray="1 7" strokeWidth="4" />
      {team.map(({ profile: { saber, id } }, i) => (
        <g key={id} transform={`rotate(${i * 60})`}>
          <path d="M-62-36 0-48 62-36" opacity=".65" />
          <path d="M0-88 8-73 0-61-8-73Z" fill={saber} strokeWidth="1.5" />
        </g>
      ))}
      <image href="/assets/ordine-emblem.webp" x="-29" y="-38" width="58" height="76" />
    </g>
  );
}

export function CthulhuWard({ team, id, victory }: { team: CthulhuLineup; id: string; victory: boolean }) {
  return (
    <>
      <Threads team={team} />
      <g transform="translate(0 295)">
        <Shield team={team} />
        {victory ? (
          <g className="abyss-reply">
            <ellipse cy="-108" rx="76" ry="260" fill={`url(#${id}-light)`} />
            <path d="M0 22-12-105 0-363 12-105Z M-17-23-74-223-33-126Z M17-23 74-223 33-126Z" fill="#ffefb5" />
          </g>
        ) : (
          <path className="abyss-split" stroke="#fff4cc" strokeWidth="2.5"
            d="M-35-56-26-26-5-21-19 10 5 19 18 62M-19 10-46 6-64 28M5 19 27-9 38-6 55-39" />
        )}
        <g className="abyss-contact">
          <circle r="157" fill={`url(#${id}-light)`} />
          <path d="M0-128 8-9 185 0 8 9 0 128-8 9-185 0-8-9Z" fill="#fffada" />
        </g>
        {Array.from({ length: 22 }, (_, i) => (
          <g key={i} transform={`rotate(${i * 360 / 22}) scale(${.7 + i * 5 % 11 / 15})`}>
            <g className="abyss-scatter" fill={victory ? "#fff2af" : "#b3ffea"}>
              <path d="M-3-18 0-61 3-13Z M14-29 17-44 20-37Z" />
              <circle r="2" /><circle cx="23" cy="-14" r="3" />
              {!victory && <path d="M-13 13 0 0 4 25-6 33Z" fill="#339699" stroke="#ffedac" />}
            </g>
          </g>
        ))}
      </g>
    </>
  );
}
