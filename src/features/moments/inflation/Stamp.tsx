import { ease, phase, pulse } from "../../people/sceneMotion";
import { seededRoll } from "../../tournaments/finalDuel";
import { degrees, jump, mix, oscillation, PAPER, penTip, stampPose, type Impact } from "./sequence";

export function FountainPen({ time, elapsed, force }: { time: number; elapsed: number; force: number }) {
  const reach = ease(2.46, 3.21, time) - ease(3.88, 4.52, time);
  const tip = penTip(time);
  const angle = PAPER.angle * Math.PI / 180;
  const x = mix(161, PAPER.x + tip.x * Math.cos(angle) - tip.y * Math.sin(angle), reach) + ease(.03, .31, elapsed) * 35 * force;
  const y = mix(559, PAPER.y + tip.x * Math.sin(angle) + tip.y * Math.cos(angle), reach)
    - 102 * Math.sin(Math.PI * reach) - jump(elapsed, .34, 33 * force);
  const turn = mix(-.34, .73, reach) - .39 * Math.sin(Math.PI * reach) + .088 * Math.sin(Math.PI * (tip.first + tip.second))
    + force * (.14 * oscillation(elapsed, 19, 5) - .22 * ease(.04, .31, elapsed));
  return (
    <image href="/assets/light-inflation/pen.webp" x="-26" y="-236" width="54" height="252"
      transform={`translate(${x} ${y}) rotate(${degrees(turn)})`} />
  );
}

const random = seededRoll("timbro");
const sparks = Array.from({ length: 53 }, () => ({
  angle: random() * Math.PI * 2, distance: .68 + random() * .66,
}));

function Shock({ elapsed, force }: { elapsed: number; force: number }) {
  const u = phase(0, .52, elapsed);
  if (!u || u >= 1) return null;
  const spread = 1 - (1 - u) ** 2;
  return (
    <g style={{ mixBlendMode: "screen" }}>
      <ellipse rx="510" ry="211" fill="url(#ld-warm)" opacity={force * .54 * (1 - ease(.009, .17, elapsed))} />
      <ellipse rx={117 + 447 * spread} ry={38 + 151 * spread} fill="none" stroke="#fff5b4"
        strokeWidth={3.5 * (1 - u) + .5} opacity={.53 * force * (1 - u) ** 3} />
      <g opacity={force * (1 - u)}>
        {sparks.map(({ angle, distance }, i) => {
          const r = (126 + 282 * u * force) * distance;
          const x = r * Math.cos(angle);
          const y = r * .57 * Math.sin(angle) - 106 * Math.sin(Math.PI * u) + 52 * u * u;
          return i % 6 === 0 ? <use key={i} href="#ld-glint" x={x} y={y} /> :
            <line key={i} x1={x} y1={y} x2={x + 12 * Math.cos(angle)} y2={y + 9 * Math.sin(angle)} stroke="#ffda82" strokeWidth="2" />;
        })}
      </g>
    </g>
  );
}

export function Stamp({ elapsed, impact }: { elapsed: number; impact: Impact }) {
  if (elapsed < -.71 || elapsed > .64) return null;
  const { x, y, angle, scale, compression } = stampPose(elapsed, impact);
  // A contatto il centro della base e l'impronta hanno la stessa origine e inclinazione.
  return (
    <g transform={`translate(${PAPER.x} ${PAPER.y}) rotate(${PAPER.angle}) translate(0 ${PAPER.stampY}) rotate(${PAPER.stampAngle})`}>
      <ellipse rx="208" ry="81" fill="url(#ld-shadow)" opacity={pulse(-.51, -.14, .11, .47, elapsed)} />
      <image href="/assets/light-inflation/stamp.webp" x="-154" y="-232" width="334" height="324"
        transform={`translate(${x} ${y}) rotate(${angle}) scale(${scale} ${scale * compression})`} />
      <Shock elapsed={elapsed} force={.2 + .8 * impact.strength} />
    </g>
  );
}
