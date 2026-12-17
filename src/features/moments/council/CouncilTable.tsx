import { memo } from "react";
import { Icon, type IconName } from "../../../components/common/Icon";
import { ease, pulse } from "../../people/sceneMotion";
import { CouncilSeal } from "./CouncilSeal";
import { TABLE } from "./councilSeating";

const sectors: IconName[] = ["megaphone", "calendar", "people", "wrench", "gift"];
interface SeatLight { index: number; x: number; y: number; lit: number }

const Walnut = memo(function Walnut() {
  return (
    <>
      <defs>
        <linearGradient id="council-rim" x2="0" y2="1">
          <stop stopColor="#0d111c" /><stop offset=".58" stopColor="#0e121f" />
          <stop offset=".91" stopColor="#352124" /><stop offset="1" stopColor="#0f0d17" />
        </linearGradient>
        <radialGradient id="council-varnish" cx=".49" cy=".2" r=".83">
          <stop stopColor="#de9451" /><stop offset=".5" stopColor="#895236" />
          <stop offset=".9" stopColor="#422629" /><stop offset="1" stopColor="#251920" />
        </radialGradient>
        <pattern id="council-grain" width="510" height="73" patternUnits="userSpaceOnUse">
          <path d="M0 4H510M0 34H510M0 56H510" stroke="#1b101c" strokeOpacity=".36" />
          <path d="M0 5H510M0 35H510M0 57H510" stroke="#ffe0a2" strokeOpacity=".2" />
          <path d="M0 15C130 16 226 3 322 13S469 15 510 15M0 27Q184 25 266 17T510 27M0 46Q127 44 259 48T510 46M0 61Q97 72 220 65T510 61"
            stroke="#180c13" strokeWidth="1.6" strokeOpacity=".18" fill="none" />
          <path d="M0 12Q58 13 145 8T411 10L510 12M0 43Q24 38 187 42T510 43M0 67Q219 71 355 65T510 67"
            stroke="#ffb365" strokeWidth="2" strokeOpacity=".13" fill="none" />
        </pattern>
      </defs>
      <ellipse cx="640" cy="505" rx="348" ry="126" fill="url(#council-wood)" />
      <path d="M196 393V426A444 145 0 0 0 1084 426V393Z" fill="url(#council-rim)" stroke="#0a0a15" strokeWidth="6" />
      <path d="M196 420A444 145 0 0 0 1084 420M196 404A444 145 0 0 0 1084 404"
        stroke="url(#council-brass)" strokeWidth="2" opacity=".8" fill="none" />
      <ellipse {...TABLE} fill="url(#council-varnish)" stroke="url(#council-brass)" strokeWidth="5" />
      <ellipse {...TABLE} fill="url(#council-grain)" />
      <ellipse cx="640" cy="393" rx="421" ry="137" fill="none" stroke="#ffdb92" strokeOpacity=".6" strokeWidth="1.5" />
      <ellipse cx="640" cy="393" rx="399" ry="128" fill="#171627" fillOpacity=".23" stroke="#280e19" strokeWidth="2" />
      <ellipse cx="640" cy="393" rx="393" ry="126" fill="none" stroke="#dda065" />
      <ellipse cx="640" cy="382" rx="248" ry="83" fill="#141925" stroke="#ffd088" strokeWidth="2" />
      <ellipse cx="640" cy="382" rx="238" ry="79" fill="#0b2936" stroke="#986a46" strokeWidth="1.5" />
      <g transform="translate(640 382) scale(1 .335)" fill="#b99463">
        {Array.from({ length: 64 }, (_, i) => <path key={i} transform={`rotate(${i * 360 / 64})`}
          d={i % 8 ? "M-1 -229h2v13h-2Z" : "M-5 -230L0 -211 5 -230Z"} />)}
        {Array.from({ length: 16 }, (_, i) => <path key={i} transform={`rotate(${i * 22.5})`}
          d="M0 -209L25 -70H-25Z" fill={i % 2 ? "#23404a" : "#34515b"} stroke="#567075" strokeWidth="2" />)}
      </g>
    </>
  );
});

function Sector({ icon, index, t }: { icon: IconName; index: number; t: number }) {
  const offset = index - 2;
  const x = 640 + 166 * offset;
  const y = 520 - 14 * offset ** 2;
  const time = t - Math.abs(offset) * .21;
  const reach = ease(3.55, 4.26, time);
  const lit = ease(4.05, 4.46, time);
  const shine = pulse(4, 4.34, 4.42, 4.95, time);
  return (
    <g className="council-sector">
      <path d={`M640 386Q${640 + offset * 92} 404 ${x} ${y}`} pathLength="1" strokeDasharray="1" strokeDashoffset={1 - reach}
        stroke="#94fff5" strokeWidth="2" opacity=".82" fill="none" />
      <g transform={`translate(${x} ${y}) scale(${1 + .11 * shine})`}>
        <circle cy="3" r="31" fill="#0b0c1a" />
        <circle r="49" fill="url(#council-aqua)" opacity={lit * .55 + shine * .4} />
        <circle r="29" fill="#0a1725" stroke="url(#council-brass)" strokeWidth="3" />
        <circle r="24" fill="#0f3443" stroke="#69ecf5" strokeWidth="1.4" opacity={lit} />
        <Icon name={icon} width="30" height="30" x="-15" y="-15" color="#ffe1a3" opacity={.24 + lit * .76} />
        <circle r="25" fill="url(#council-amber)" opacity={shine} />
      </g>
    </g>
  );
}

export function CouncilTable({ t, lights }: { t: number; lights: SeatLight[] }) {
  return (
    <>
      <Walnut />
      {lights.map(({ index, x, y, lit }) => {
        const travel = ease(2.42, 3.28, t - Math.abs(x - TABLE.cx) * .00048);
        return (
          <g key={index}>
            <path d={`M${x} ${y}L640 382`} stroke="#ffce7e" fill="none" strokeWidth="1.8"
              opacity={.15 + travel * .6} pathLength="1" strokeDasharray="1" strokeDashoffset={1 - travel} />
            <circle cx={x + (640 - x) * travel} cy={y + (382 - y) * travel} r="23"
              fill="url(#council-amber)" opacity={Math.sin(travel * Math.PI)} />
            <g className="council-seat-light" transform={`translate(${x} ${y})`} opacity={lit}>
              <ellipse rx="40" ry="19" fill="url(#council-amber)" />
              <path d="M0 -5L10 0 0 5 -10 0Z" fill="#fff0bd" />
            </g>
          </g>
        );
      })}
      {sectors.map((icon, index) => <Sector key={icon} icon={icon} index={index} t={t} />)}
      <CouncilSeal t={t} />
    </>
  );
}
