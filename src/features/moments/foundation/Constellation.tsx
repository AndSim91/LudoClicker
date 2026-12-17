import { EDGES, getLitStars } from "../../../content/constellation";
import { ease, phase } from "../../people/sceneMotion";
import { bell, COMPLETION, crown, goldTime, ignition, light, mix, points, type Foundation } from "./sequence";

const ticks = Array.from({ length: 144 }, (_, i) => (
  <path key={i} transform={`rotate(${i * 2.5})`} d={`M0 245v${i % 12 === 0 ? 10 : i % 3 === 0 ? 5 : 1.75}`}
    strokeWidth={i % 3 ? .72 : 1.1} />
));

function Compass({ time, finish }: { time: number; finish: number }) {
  const show = ease(2.18, 3.54, time);
  return (
    <g transform={`translate(600 280) scale(${.84 + .16 * show})`} opacity={show} color={finish > .42 ? "#fad58d" : "#95ddff"}>
      <ellipse rx="382" ry="369" fill={light.blue} opacity=".22" />
      <g stroke="currentColor" fill="none">
        <g opacity={.27 + finish * .14}>
          <circle r="242" strokeWidth=".78" />
          <path d="M-224 -70A235 235 0 0 1 224 -70M-224 70A235 235 0 0 0 224 70" strokeWidth=".5" />
          <g transform={`rotate(${(1 - show) * 27 - time})`}>{ticks}</g>
        </g>
        {[-1, 1].map(side => (
          <g key={side} transform={`scale(${side} 1)`}>
            <path d="M186 -181A260 260 0 0 1 186 181" opacity=".3" strokeWidth=".85" />
            <path d="M221 0h42" opacity=".56" /><circle cx="242" r="6" opacity=".56" />
            <use href="#fn-pin" transform="translate(242 0) scale(5)" fill="currentColor" stroke="none" opacity=".56" />
            <use href="#fn-pin" transform={`translate(0 ${side * 242}) scale(8)`} fill="currentColor" stroke="none" opacity=".48" />
          </g>
        ))}
        <circle r="232" stroke="#ffc669" opacity={finish * .76} transform="rotate(-90)"
          pathLength="1" strokeDasharray="1" strokeDashoffset={1 - finish} />
      </g>
    </g>
  );
}

type StarProps = {
  index: number;
  age: number;
  time: number;
  lightLevel?: number | null;
  gold: number;
};

function Star({ index, age, time, lightLevel, gold }: StarProps) {
  const { x, y } = points[index] ?? crown;
  const fresh = lightLevel === undefined;
  const strength = fresh ? 1 : lightLevel ?? .18;
  const mother = index === 0;
  const power = ease(-.11, .07, age) * (.955 + .045 * Math.cos(time * 4 + 7 * index));
  const burst = bell((age - .075) / (mother ? .178 : .121));
  const wave = gold - (500 - y) * .002;
  const pulse = bell((wave - 4.37) / .145);
  const hot = fresh || mother || wave > 4.35;
  const radius = (mother ? 4.5 + 1.3 * strength : fresh ? 4.8 : 1.35 + 2.6 * strength) * (1 + burst * .35 + .31 * pulse);
  const span = (mother ? 32 + strength * 10 : fresh ? 30 : 7 + 12 * strength) + burst * 27 + pulse * 21;
  const tone = mother ? " is-madre" : lightLevel === null ? " is-unknown" : "";
  const name = fresh ? "moment-star-new" : "moment-star" + tone;
  return (
    <g className={name} transform={`translate(${x} ${y})`} opacity={power}>
      <g style={{ mixBlendMode: "screen" }}>
        <circle r={span * 1.65} fill={hot ? light.gold : light.blue} opacity={.52 + .26 * burst + .22 * pulse} />
        <circle r={span * .69} fill={hot ? light.white : light.blue} />
        {(mother || fresh) && <ellipse rx={(mother ? 107 : 53) + burst * 59} ry={1.5 + burst * 1.5} fill={light.white} />}
      </g>
      <use href="#fn-pin" fill={hot ? "#fff0ab" : "#adf5ff"}
        transform={`scale(.89 1) scale(${radius * (mother ? 4.6 : fresh ? 3.6 : 2.72)})`} />
      <circle r={radius * .85} fill="#fffde6" />
      {(mother || fresh) && age < .64 && <circle r={10 + 32 * ease(0, .64, age)}
        opacity={.85 * (1 - phase(0, .64, age))} stroke="#fff6c1" fill="none" />}
    </g>
  );
}

export function Constellation({ time, content }: { time: number; content: Foundation }) {
  const before = content.stars.length;
  const after = getLitStars(content.number - 1);
  const complete = content.number === COMPLETION;
  const extra = content.number > COMPLETION;
  const gold = complete ? goldTime(time) : 0;
  const opacity = 1 - ease(4.7, 5.37, gold);
  const vertices = extra ? [...points, crown] : points;
  const edges = extra ? [...EDGES, [0, points.length]] : EDGES;
  const dates = vertices.map((_, i) => i === points.length ? 3.96 : ignition(i, before, complete));
  return (
    <>
      <Compass time={time} finish={ease(4.48, 5.98, gold)} />
      <g opacity={opacity}>
        <g className="moment-constellation-ghost" opacity={ease(2.18, 2.83, time)}>
          {EDGES.map(([a, b]) => <line key={b + "-" + a} x1={points[a].x} y1={points[a].y}
            x2={points[b].x} y2={points[b].y} stroke="#6dcaff58" />)}
          {points.map(({ x, y }, i) => i < after ? null : (
            <circle key={i} cx={x} cy={y} r="2.3" fill="#83cdf19e" stroke="#68c5ff30" strokeWidth="2" />
          ))}
        </g>
        {edges.map(([a, b]) => {
          if (!extra && Math.max(a, b) >= after) return null;
          const start = vertices[a], end = vertices[b];
          const age = time - Math.max(dates[a], dates[b]);
          const p = phase(-.16, .01, age);
          if (!p) return null;
          const flash = bell(age / .23);
          const wave = ease(4.12, 4.59, gold - (500 - end.y) * .0019);
          const color = Math.max(a, b) >= before || wave > .5 ? "#ffd078" : "#72d5ff";
          const d = `M${start.x} ${start.y}L${mix(start.x, end.x, p)} ${mix(start.y, end.y, p)}`;
          return (
            <g key={a + "-" + b} stroke={color}>
              <path d={d} strokeWidth={6 + flash * 4} opacity={.19 + .13 * flash} />
              <path d={d} strokeWidth={1.43 + .75 * flash + wave} />
              <path d={d} stroke="white" opacity={.21 + .58 * flash} />
            </g>
          );
        })}
        {vertices.map((_, i) => (extra || i < after) && (
          <Star key={i} index={i} time={time} age={time - dates[i]} gold={gold} lightLevel={content.stars[i]?.light} />
        ))}
      </g>
    </>
  );
}
