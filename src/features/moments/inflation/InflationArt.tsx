import { preload } from "react-dom";
import { useOutlookTheme } from "../../../shared/useOutlookTheme";
import { ease } from "../../people/sceneMotion";
import { seededRoll } from "../../tournaments/finalDuel";
import { useMomentTime } from "../useMomentTime";
import { Espresso, Saucer } from "./Espresso";
import { Envelope, Letter } from "./Letter";
import { Office } from "./Office";
import { FountainPen, Stamp } from "./Stamp";
import { bell, HIT, inflationImpact, oscillation, type Decree } from "./sequence";
import "../../../styles/inflation.css";

const random = seededRoll("lampada");
const dust = Array.from({ length: 42 }, () => ({ x: random() * 254, y: random() * 460, size: .23 + random() * 1.7 }));

const lighting = (
  <defs>
    <radialGradient id="ld-shadow">
      <stop stopColor="#0d0915" /><stop offset="1" stopColor="#120a19" stopOpacity="0" />
    </radialGradient>
    <radialGradient id="ld-warm">
      <stop stopColor="#ffba36" /><stop offset="1" stopColor="#ff9b22" stopOpacity="0" />
    </radialGradient>
    <linearGradient id="ld-beam" x2="0" y2="1">
      <stop stopColor="#ffba43" stopOpacity=".64" /><stop offset=".5" stopColor="#ffaf36" stopOpacity=".25" />
      <stop offset="1" stopColor="#ff9819" stopOpacity="0" />
    </linearGradient>
    <linearGradient id="ld-steam" x2="0" y2="1">
      <stop stopColor="#fff5cb" stopOpacity="0" /><stop offset=".5" stopColor="#fff2cc" />
      <stop offset="1" stopColor="#fff7dd" stopOpacity="0" />
    </linearGradient>
    <radialGradient id="ld-vignette" cx=".49" cy=".45" r=".71">
      <stop offset=".44" stopColor="#00091f" stopOpacity="0" /><stop offset=".75" stopColor="#09051d" stopOpacity=".16" />
      <stop offset="1" stopColor="#010623" stopOpacity=".64" />
    </radialGradient>
    <linearGradient id="ld-bottom-shade" x2="0" y2="1">
      <stop stopColor="#02051b" stopOpacity="0" /><stop offset="1" stopColor="#010724" stopOpacity=".7" />
    </linearGradient>
    <g id="ld-glint">
      <circle r="16" fill="url(#ld-warm)" opacity=".8" />
      <path d="M0 -8Q.64 -.64 6.4 0Q.56 .56 0 8Q-.56 .56 -6.4 0Q-.64 -.64 0 -8" fill="#fff9cb" />
    </g>
  </defs>
);

export function InflationArt({ content, finished }: { content: Decree; finished: boolean }) {
  const outlook = useOutlookTheme();
  const impact = inflationImpact(content.rate);
  const time = useMomentTime(finished, outlook, impact.durationMs);
  if (outlook) return null;
  if (time === 0) {
    // Carica i dettagli mentre entra la busta, prima che servano all'animazione.
    for (const part of ["paper", "ink", "stamp"]) preload(`/assets/light-inflation/${part}.webp`, { as: "image" });
  }

  // Tutti gli oggetti reagiscono all'istante in cui il timbro tocca il foglio.
  const elapsed = time - HIT;
  const force = impact.strength;
  const shake = force * oscillation(elapsed, 82, 9);
  const y = force * oscillation(elapsed, 58, 8);
  const zoom = 1 + .016 * ease(.12, 2.4, time) + force * .024 * bell((elapsed + .098) / .21);
  return (
    <svg className="moment-art ld-office" viewBox="0 0 1200 750" aria-hidden="true">
      {lighting}
      <g transform={`translate(${600 + shake * 14} ${375 + y * 18}) rotate(${.46 * shake}) scale(${zoom}) translate(-600 -375)`}>
        <Office time={time} elapsed={elapsed} force={force} />
        <Saucer elapsed={elapsed} impact={impact} />
        <Envelope time={time}>
          <Letter time={time} elapsed={elapsed} force={force} content={content} />
        </Envelope>
        <FountainPen time={time} elapsed={elapsed} force={force} />
        <Stamp elapsed={elapsed} impact={impact} />
        <Espresso time={time} elapsed={elapsed} impact={impact} />
      </g>
      <g fill="#ffeab9">
        {dust.map(({ x, y, size }, i) => <circle key={i} cx={x + 13 * Math.sin(i + time)} cy={100 + (y - 13 * time + 460) % 360}
          opacity={.34 + .27 * Math.cos(time * 2 + i)} r={size} />)}
      </g>
      <rect width="1200" height="750" fill="url(#ld-vignette)" />
      <rect y="642" width="1200" height="108" fill="url(#ld-bottom-shade)" />
    </svg>
  );
}
