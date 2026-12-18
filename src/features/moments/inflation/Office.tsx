import { HarborWindow } from "../../harbor/HarborWindow";
import { frameHarbor } from "../../harbor/harborGeometry";
import { ease } from "../../people/sceneMotion";
import { seededRoll } from "../../tournaments/finalDuel";
import { bell, degrees, jump, oscillation } from "./sequence";

const random = seededRoll("ordini");
const port = frameHarbor(183, -270, 880);
const folders = Array.from({ length: 7 }, () => ({ x: random() * 11, angle: random() * 14 - 7 }));
const chain = Array.from({ length: 24 }, (_, i) => <circle key={i} cy={1 + 4 * i} r="1.4" fill="#ffe29a" />);

function Folders({ elapsed, force }: { elapsed: number; force: number }) {
  return (
    <g transform="translate(1113 262) rotate(4.47)">
      <ellipse cx="34" cy="28" rx="229" ry="97" fill="url(#ld-shadow)" />
      {folders.map(({ x, angle }, i) => {
        const height = jump(elapsed - .012 * i, .285 + i * .012, 5 * force * i);
        const turn = angle + oscillation(elapsed, 17, 5) * i * .92 * force;
        return (
          <g key={i} transform={`translate(${x + 5 * ease(.09, .43, elapsed) * force} ${34 - 12 * i - height}) rotate(${turn})`}>
            {i === folders.length - 1 ? <image href="/assets/light-inflation/orders.webp" x="-116" y="-64" width="236" height="126" /> : (
              <>
                <rect x="-110" y="-53" width="228" height="109" fill={i % 2 ? "#59302a" : "#33333b"} rx="5" />
                <rect x="-109" y="-54" width="226" height="104" fill="#836452" rx="3" />
                <path d="M-109 43H116M-109 47H116" stroke="#483136" />
                <rect x="-113" y="-58" width="231" height="99" rx="4" fill={i % 3 ? "#d5af75" : "#985531"} />
              </>
            )}
          </g>
        );
      })}
    </g>
  );
}

export function Office({ time, elapsed, force }: { time: number; elapsed: number; force: number }) {
  const turn = degrees(Math.sin(time * 2.7) * .055 + oscillation(elapsed, 14, 1.8) * .72 * force);
  const flicker = (.68 * bell((elapsed - .12) / .044) + .4 * bell((elapsed - .248) / .05)) * force ** 3;
  return (
    <>
      <image href="/assets/light-inflation/office.webp" x="-60" y="-60" width="1320" height="870" />
      <HarborWindow view={port}
        glass="M186 -60H224V104H186Z M251 -60H462V104H251Z M489 -60H834V104H489Z M862 -60H1056V104H862Z" />
      <image href="/assets/light-inflation/calendar.webp" x="-65" y="-89" width="142" height="140"
        transform={`translate(1028 ${131 - jump(elapsed, .27, 27 * force)}) rotate(${4.18 + oscillation(elapsed, 25, 5) * 8 * force})`} />
      <Folders elapsed={elapsed} force={force} />
      <image href="/assets/light-inflation/ledger.webp" x="-120" y="285" width="410" height="394"
        transform={`translate(${4 * oscillation(elapsed, 21, 6) * force} ${-jump(elapsed, .175, 6 * force)})`} />
      <g transform="translate(135 254) rotate(-1.375)">
        <g transform={`translate(89 -129) rotate(${turn})`}>
          <path d="M0 0V94" stroke="#d59b49" strokeWidth="1.25" />
          {chain}
          <ellipse cy="96" rx="5" ry="8" fill="#dc9a43" stroke="#fdd790" />
        </g>
        <image href="/assets/light-inflation/shade.webp" x="-138" y="-69" width="276" height="114"
          transform={`translate(0 -168) rotate(${oscillation(elapsed, 20, 5) * 4.75 * force})`} />
      </g>
      <g style={{ mixBlendMode: "screen" }} opacity={1 - flicker}>
        <path d="M20 110L254 106L529 491H-91Z" fill="url(#ld-beam)" />
        <ellipse cx="141" cy="112" rx="198" ry="62" fill="url(#ld-warm)" opacity=".78" />
        <ellipse cx="140" cy="113" rx="166" ry="19" fill="url(#ld-warm)" opacity=".81" />
        <ellipse cx="203" cy="203" rx="320" ry="217" fill="url(#ld-warm)" opacity=".34" />
      </g>
      {flicker > .001 && <rect x="-60" y="-60" width="1320" height="870" fill="#111328" opacity={.64 * flicker} />}
    </>
  );
}
