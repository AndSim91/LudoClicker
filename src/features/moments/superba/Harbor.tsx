import { GenoaHarbor } from "../../harbor/GenoaHarbor";
import { frameHarbor } from "../../harbor/harborGeometry";
import { ease, pulse } from "../../people/sceneMotion";
import { medalY, TURN_MIDPOINT } from "./medalMotion";

const GOLD = ["#ffb239", "#ffdf85", "#f57e3d", "#ff9940", "#ffeab0"];
const BLUE = ["#12a8d1", "#74f8f2", "#1075ae", "#61b7eb", "#e1fff7"];
const STROKES = Array.from({ length: 97 }, (_, i) => {
  const u = i / 96;
  const r = 10 + 127 * u;
  const length = 7 + i * 127 % 32;
  return {
    u,
    d: `M0 ${-r}q${length * .48} -2 ${length} ${length ** 2 / (r * 2) - 6}`,
    transform: `rotate(${u * 18.6 * 180 / Math.PI})`,
  };
});

// I due vortici riprendono le pennellate della prima edizione, La Superba Stellata.
function Vortex({ time, warm }: { time: number; warm: boolean }) {
  const start = warm ? 2.56 : 2.18;
  if (time <= start) return null;
  const colors = warm ? GOLD : BLUE;
  const glow = warm ? "url(#sb-gilt)" : "url(#sb-ice)";
  const position = warm ? "translate(315 179) scale(.85)" : "translate(869 238) scale(.94 -.94)";
  const progress = ease(start, start + 1.5, time);
  const angle = (warm ? 1 : -1) * (-160 * (1 - progress) + 6 * time);
  return (
    <g transform={`${position} rotate(${angle})`} opacity={progress * (1 - .38 * ease(4.5, 6.35, time))}>
      <circle r="177" fill={glow} opacity=".46" />
      <g fill="none" strokeLinecap="round">
        {STROKES.map(({ u, d, transform }, i) => (
          <path key={i} d={d} transform={transform} strokeWidth={2 + i * 19 % 5} stroke={colors[i % 5]}
            opacity={(1 - .7 * u) * (.4 + .26 * Math.sin(time * 3 + i * 8)) * ease(u - .45, u, progress)} />
        ))}
        {colors.map((color, i) => (
          <circle key={color} r={25 + i * 24} stroke={color} strokeWidth={1.6 + i % 3}
            opacity=".56" strokeDasharray="2 7 11 19 41 13 3 12" strokeDashoffset={time * -12 + i * 11} />
        ))}
      </g>
      <circle r="57" fill={glow} />
      <path fill="#fff3cd" d="M0 -18 Q2 -2 12 0 Q1 1 0 18 Q-2 2 -12 0 Q-2 -1 0 -18" />
    </g>
  );
}

const { frame, lamp } = frameHarbor(0, -13, 1200);
const port = <GenoaHarbor {...frame} lights="stars" />;
const zoomAt = (time: number) => 1 + .09 * (1 - ease(.3, 4.75, time));
// Solo il porto arretra. Riportiamo il centro della medaglia nel suo spazio al momento del lampo.
const targetY = 340 + (medalY(TURN_MIDPOINT) - 340) / zoomAt(TURN_MIDPOINT);
const targetAngle = Math.atan2(lamp.y - targetY, lamp.x - 600) * 180 / Math.PI;

function Lanterna({ time }: { time: number }) {
  const flash = pulse(1.46, 2.43, 2.56, 3.8, time);
  const angle = targetAngle - 42 * (1 - ease(.7, TURN_MIDPOINT, time))
    + 10 * ease(TURN_MIDPOINT, 4.49, time) - 7 * ease(4.49, 6.5, time);
  return (
    <g className="superba-tower" transform={`translate(${lamp.x} ${lamp.y})`}>
      <g transform={`rotate(${angle})`} opacity={.4 + .55 * flash}>
        <path d="M0 -4L-1130 -198V202L0 4Z" fill="url(#sb-beam)" />
        <path d="M0 -2L-1100 -54V74L0 2Z" fill="url(#sb-beam)" opacity=".6" />
      </g>
      <circle r={62 + 54 * flash} fill="url(#sb-gilt)" opacity={.8 + .13 * Math.sin(time * 4)} />
      <circle className="superba-lamp" r="6.2" fill="#ffffec" />
      <path d="M-47 0H47M0 -21V21" stroke="#fff2a1" opacity=".8" />
    </g>
  );
}

export function Harbor({ time }: { time: number }) {
  const zoom = zoomAt(time);
  return (
    <g opacity={ease(.31, 2.1, time)}>
      <g transform={`translate(600 340) scale(${zoom}) translate(-600 -340)`}>
        {port}
        <rect width="1200" height="690" fill="url(#sb-veil)" />
        <Lanterna time={time} />
      </g>
      <Vortex time={time} warm />
      <Vortex time={time} warm={false} />
    </g>
  );
}
