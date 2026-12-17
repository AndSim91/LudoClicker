import { memo, useId } from "react";
import { useOutlookTheme } from "../../shared/useOutlookTheme";
import { ease, phase } from "../people/sceneMotion";
import { BLUEPRINTS, type Blueprint } from "./gadgetBlueprints";
import { useMomentTime } from "./useMomentTime";

const arc = (a: number, b: number, t: number) => Math.sin(Math.PI * phase(a, b, t));

const Lighting = memo(function Lighting() {
  return (
    <defs>
      <radialGradient id="lab-spark">
        <stop stopColor="#bafcff" /><stop offset="1" stopColor="#5dfbff" stopOpacity="0" />
      </radialGradient>
      <radialGradient id="lab-foil">
        <stop stopColor="#fff8d3" /><stop offset="1" stopColor="#ffc970" stopOpacity="0" />
      </radialGradient>
      <radialGradient id="lab-shadow">
        <stop stopColor="#020617" /><stop offset="1" stopColor="#020617" stopOpacity="0" />
      </radialGradient>
      <radialGradient id="lab-shade" r=".7">
        <stop offset=".36" stopColor="#021025" stopOpacity="0" />
        <stop offset="1" stopColor="#010617" stopOpacity=".53" />
      </radialGradient>
      <linearGradient id="lab-footer" x2="0" y2="1">
        <stop stopColor="#051225" stopOpacity="0" />
        <stop offset=".53" stopColor="#031225" stopOpacity=".8" />
        <stop offset="1" stopColor="#020c1b" />
      </linearGradient>
      <g id="lab-glint">
        <circle r="35" fill="url(#lab-spark)" opacity=".55" />
        <path d="M0 -16Q1 -2 12 0Q1 2 0 16Q-1 2 -12 0Q-1 -2 0 -16" fill="#ffffec" />
      </g>
    </defs>
  );
});

// La punta luminosa percorre esattamente il tratto che sta disegnando.
function Outline({ strokes, progress }: { strokes: Blueprint["strokes"]; progress: number }) {
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      {strokes.map(([end, d], i) => {
        const part = phase(strokes[i - 1]?.[0] ?? 0, end, progress);
        if (!part) return null;
        return (
          <g key={d}>
            <path d={d} pathLength="1" strokeDasharray={`${part} 1`} stroke="#6af6ff50" strokeWidth="8" />
            <path d={d} pathLength="1" strokeDasharray={`${part} 1`} stroke="#defbff" strokeWidth="3" />
            {part < 1 && <use href="#lab-glint" style={{
              offsetPath: `path("${d}")`, offsetDistance: `${part * 100}%`, offsetAnchor: "0 0",
            }} />}
          </g>
        );
      })}
    </g>
  );
}

function Foil({ edge, width, time }: { edge: number; width: number; time: number }) {
  const sparks = phase(.35, 1.16, time);
  return (
    <>
      <g transform={`translate(0 ${edge})`} opacity={arc(0, .61, time)}>
        <ellipse rx={width * .68} ry="22" fill="url(#lab-foil)" opacity=".56" />
        <path d={`M${-.44 * width} 0h${.88 * width}`} stroke="#fff0c1" strokeWidth="2.5" />
        <use href="#lab-glint" />
      </g>
      {sparks > 0 && sparks < 1 && (
        <g transform={`translate(0 ${edge + 155 * sparks ** 2}) scale(${Math.sqrt(sparks)})`}
          opacity={1 - sparks} stroke="#ffe5ac" strokeWidth="3">
          {Array.from({ length: 28 }, (_, i) => (
            <path key={i} transform={`rotate(${i * 137})`} d={`M${24 + 41 * i % 106} 0h${4 + i % 6}`} />
          ))}
        </g>
      )}
      <use href="#lab-glint" x={width * (.29 - .62 * phase(.53, 1.39, time))} y="-28" opacity={arc(.53, 1.39, time)} />
    </>
  );
}

function Project({ item, index, time }: { item: Blueprint; index: number; time: number }) {
  const clip = useId();
  const { x, y, angle, width, height, strokes, product } = item;
  const draw = ease(.24, 1.08, time - index * .52);
  const local = time - 2.53 - index * .43;
  const fill = ease(0, .61, local), jump = arc(.06, .85, local), rise = ease(.17, .8, local);
  const edge = (1 - fill) * (height + 36) - height / 2 - 18;
  // Le immagini includono un margine trasparente per l'ombra sul foglio.
  const w = width + 104, h = height + 104;
  return (
    <g transform={`translate(${x} ${y}) rotate(${angle})`}>
      <g opacity={1 - rise * .85}><Outline strokes={strokes} progress={draw} /></g>
      <g className="gadget-real" opacity={fill > 0 ? 1 : 0}>
        <clipPath id={clip}><rect x={-w / 2} y={edge} width={w} height={h} /></clipPath>
        <ellipse cy={24 + jump * 33} rx={width * .72} ry={height * .48} fill="url(#lab-shadow)" opacity={rise * .82} />
        <g transform={`translate(0 ${-6 * rise - 23 * jump}) rotate(${Math.sin(index + 1) * jump * 5}) scale(${1 + .046 * rise + .026 * jump})`}>
          <image href={`/assets/gadget-lab/${product}.webp`} x={-w / 2} y={-h / 2} width={w} height={h}
            clipPath={fill < 1 ? `url(#${clip})` : undefined} />
        </g>
        {local > 0 && local < 1.39 && <Foil edge={edge} width={width} time={local} />}
      </g>
    </g>
  );
}

export function GadgetArt({ finished }: { finished: boolean }) {
  const outlook = useOutlookTheme();
  const t = useMomentTime(finished, outlook);
  if (outlook) return null;
  const pull = ease(.3, 3.58, t);
  const zoom = 1.47 - .47 * pull + .026 * arc(3.66, 6.42, t);
  return (
    <svg className="moment-art moment-gadget" viewBox="0 0 1280 800" aria-hidden="true">
      <Lighting />
      <g transform={`translate(640 ${358 - 35 * pull}) scale(${zoom}) translate(${-478 - 162 * pull} -323)`}>
        <image href="/assets/gadget-lab/bench.webp" width="1280" height="800" />
        {BLUEPRINTS.map((item, index) => <Project key={item.product} item={item} index={index} time={t} />)}
        {Array.from({ length: 48 }, (_, i) => (
          <circle key={i} cx={(i * 787) % 1280 + 26 * Math.sin(i + t)} cy={(i * 461) % 800 - 14 * t}
            r={.6 + i % 5 * .4} fill="#fff1c7" opacity={.13 + .32 * Math.abs(Math.sin(t + i))} />
        ))}
      </g>
      <rect width="1280" height="800" fill="url(#lab-shade)" />
      <rect y="442" width="1280" height="358" fill="url(#lab-footer)" opacity={.24 + .76 * ease(4.29, 5.6, t)} />
      <g opacity={ease(4.27, 5.01, t)}>
        <path d="M574 572H706" stroke="#fffde5" strokeWidth="5" />
        <path d="M574 572H618" stroke="#3fc98c" strokeWidth="5" />
        <path d="M662 572H706" stroke="#fa5149" strokeWidth="5" />
      </g>
    </svg>
  );
}
