import { useId } from "react";
import { AthleteFigure } from "../people/AthleteFigure";
import { POSES } from "../people/athletePoses";
import { BladeScale, SportLight } from "../people/AthleteLights";
import { HILT_FRONT, LIGHT_LENGTH } from "../people/athleteEquipment";
import type { MemberProfile } from "../people/memberProfile";
import { ease, phase } from "../people/sceneMotion";
import { runes, slots, diffuse, seq } from "./pierDesign";
import { PierScene } from "./PierScene";
import { useConvocation } from "./useConvocation";

const { sin, cos, PI: pi } = Math;
type PlaceProps = { i: number; prefix: string; age: number; profile?: MemberProfile };
function Rune({ i, profile, age: time, prefix }: PlaceProps) {
  const { dx, dy, x, y } = slots[i],
    c = profile?.saber || "#80aca9";
  const u = ease(0.81, 1.67, time),
    lit = ease(1.47, 1.74, time);
  const pop = sin(pi * phase(1.48, 2.1, time));
  const track = (v: number) => {
    const bend = sin(v * pi);
    return [
      (x + Math.sign(x) * 78) * (1 - v) + dx * v + Math.sign(x) * 128 * bend,
      (y - 4) * (1 - v) + dy * v - 175 * bend,
    ];
  };
  return (
    <>
      {u > 0 && u < 1 && (
        <g>
          {seq(16, (j) => {
            const point = track(Math.max(0, u - j * 0.012));
            return <circle key={j} cx={point[0]} cy={point[1]} r={5 - j * 0.29} fill={c} opacity={1 - j / 16} />;
          })}
          <g transform={"translate(" + track(u) + ")"}>
            <circle r="34" fill={"url(#" + prefix + "-a" + i + ")"} />
            <use href={"#" + prefix + "-glint"} />
          </g>
        </g>
      )}
      <g transform={"translate(" + dx + " " + dy + ") scale(" + (1 + 0.22 * pop) + ")"}>
        {lit > 0 && <circle r={45 + 36 * pop} opacity={lit * 0.75} fill={"url(#" + prefix + "-a" + i + ")"} />}
        <path d="M0-23 17 0 0 23-17 0Z" fill="#061326" stroke={lit > 0.3 ? "#fff5b4" : "#c6ac71"} strokeWidth="1.8" />
        <path d="M0-18 12 0 0 18-12 0Z" stroke={c} strokeWidth=".8" fill={c} fillOpacity={0.04 + lit * 0.83} />
        <path
          d={runes[i]}
          stroke={lit > 0.3 ? "white" : "#acccc5"}
          strokeWidth="2.25"
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {lit > 0 && (
          <g opacity={Math.max(pop, 0.19)}>
            <use href={"#" + prefix + "-glint"} transform={"scale(" + (1 + pop) + ")"} />
          </g>
        )}
      </g>
    </>
  );
}

function Arrival({
  profile,
  step,
  age,
}: {
  profile: MemberProfile;
  step: ReturnType<typeof POSES.walkForward>;
  age: number;
}) {
  const { pose, lights } = POSES.presentWeapon(step, profile, ease(0.32, 0.97, age));
  return (
    <AthleteFigure
      x={0}
      facing={1}
      shape={pose}
      feet={step.feet}
      uniform={profile.uniform}
      gender={profile.gender}
      hair={profile.hair}
    >
      {lights.map(({ kind, hand, angle }, index) => {
        const light = kind === "staff" ? ease(0.94, 1.32, age) : index ? ease(0.84, 1.24, age) : ease(0.69, 1.09, age);
        return (
          <SportLight
            key={index}
            kind={kind}
            x={hand[0]}
            y={hand[1]}
            angle={angle}
            color={profile.saber}
            hilt={profile.hilt}
            twoHands={pose.joined}
            off={light <= 0}
            extent={HILT_FRONT[kind] + (LIGHT_LENGTH[kind] - HILT_FRONT[kind]) * light}
          />
        );
      })}
    </AthleteFigure>
  );
}
function Place({ i, age, profile, prefix }: PlaceProps) {
  const { side, x, y, size } = slots[i],
    id = prefix + "-slot" + i,
    fill = "url(#" + prefix + "-a" + i + ")",
    c = profile?.saber || "#507781";
  const flash = sin(pi * phase(0.02, 1.21, age)),
    light = ease(0, 0.39, age);
  const step = POSES.walkForward(
    age / 1.1,
    (f) => ({ x: x - side * 30 * (1 - f), y: y - 58 * (1 - f), size: size * (0.76 + 0.24 * f) }),
    3,
    side === 1 ? 1 : -1,
    7,
  );
  const footX = step.x - x,
    footY = step.y - y;
  return (
    <g data-athlete={profile?.id} color={profile?.saber} transform={"translate(" + x + " " + y + ")"}>
      <defs>{diffuse(prefix + "-a" + i, c)}</defs>
      <ellipse rx="146" ry="38" fill={fill} opacity={0.17 + light * 0.4} />
      <g transform="scale(1 .245)">
        <circle r="91" fill="#030f22" fillOpacity=".75" stroke={c} strokeWidth="3" />
        <circle
          r="83"
          fill="none"
          stroke={profile ? "#debc74" : "#6b938d"}
          strokeWidth="6"
          strokeDasharray="1 9"
          opacity=".8"
        />
        <circle r="77" fill={fill} stroke={c} strokeWidth="1.6" fillOpacity=".27" />
        {profile && <circle r={72 + 40 * phase(0, 1, age)} fill="none" stroke={c} strokeWidth="3" opacity={flash} />}
        <path d="M-104 0 0-98 104 0 0 98Z" stroke="#b9a375" fill="none" opacity=".74" strokeWidth="1.5" />
      </g>
      {profile && age >= 0 && (
        <>
          <ellipse cy="-92" rx="110" ry="164" fill={fill} opacity={flash * 0.59 + light * 0.16} />
          <g
            transform={"translate(" + footX + " " + footY + ") scale(" + -side * step.size + " " + step.size + ")"}
            opacity={light}
          >
            <ellipse rx="17" ry="3" fill="#000a19" opacity=".82" />
            <use href={"#" + id} transform="scale(1 -.34)" opacity=".145" />
            <g id={id} transform="translate(0 -150)">
              <BladeScale scale={step.size} reference={2.75}>
                <Arrival profile={profile} step={step} age={age} />
              </BladeScale>
            </g>
          </g>
          {age < 1.6 &&
            seq(22, (k) => {
              const a = k * 2.4,
                v = phase((k % 4) * 0.09, 1.13 + (k % 4) * 0.1, age);
              return (
                <circle
                  key={k}
                  cx={cos(a) * (42 + 50 * v)}
                  cy={-sin(v * pi * 0.68) * (70 + ((k * 29) % 135)) + v * 16}
                  r={1 + (k % 3) * 0.8}
                  fill={c}
                  opacity={sin(pi * v)}
                />
              );
            })}
        </>
      )}
      {!profile && (
        <>
          <text textAnchor="middle" y="8" className="pier-number" fill="#96c7c1">
            {["I", "II", "III", "IV", "V", "VI"][i]}
          </text>
          <path d="M0-20 5-15 0-10-5-15Z" fill="#98835b" />
        </>
      )}
    </g>
  );
}

export function PierGate({ team }: { team: MemberProfile[] }) {
  const prefix = useId();
  const times = useConvocation(
    team.map((profile) => profile.id),
    4.3,
  );
  const age = team.length === slots.length ? Math.min(...times) - 1.57 : -3;
  const places = slots.map(({ i }) => ({ i, prefix, profile: team[i], age: times[i] ?? -1 }));
  return (
    <svg className="chronicles-gate pier-gate" viewBox="-720 0 1440 548" aria-hidden="true" fill="none">
      <PierScene prefix={prefix} age={age} />
      {places.map((place) => (
        <Place key={place.i} {...place} />
      ))}
      {places.map((place) => (
        <Rune key={place.i} {...place} />
      ))}
    </svg>
  );
}
