import type { CSSProperties } from "react";
import { CONSTELLATION_SIZE, getLitStars } from "../../../content/constellation";
import { formatStat } from "../../../shared/formatters";
import { motionReduced } from "../../../shared/motion";
import { useOutlookTheme } from "../../../shared/useOutlookTheme";
import { ease, phase } from "../../people/sceneMotion";
import { useMomentTime } from "../useMomentTime";
import { Constellation } from "./Constellation";
import { Comet, Lanterna } from "./Lanterna";
import { OrderSeal } from "./OrderSeal";
import { Sky } from "./Sky";
import { camera, COMPLETION, foundationDuration, labelPoint, type Foundation } from "./sequence";
import "../../../styles/foundation.css";

function Pointer({ time, school, next }: { time: number; school: number; next: boolean }) {
  const { x, y } = labelPoint(school, next);
  const side = next ? 1 : -1;
  const cx = 600 + side * 264;
  const cy = next ? 319 : 260;
  const end = cx + side * 32;
  const color = next ? "#ffd47a" : "#abefff";
  const start = next ? 3.96 : 3.37;
  const progress = ease(start, start + .51, time);
  return (
    <g className="fn-pointer" opacity={progress}>
      <path d={`M${x} ${y}H${x + side * (school >= COMPLETION - 1 ? 132 : 94)}L${cx} ${cy}H${end}`}
        fill="none" stroke={color} opacity=".65" pathLength="1" strokeDasharray="1" strokeDashoffset={1 - progress} />
      <g opacity={ease(start + .22, start + .57, time)}>
        <circle cx={end} cy={cy} r="12" fill={next ? "url(#fn-gold)" : "url(#fn-blue)"} />
        <circle cx={end} cy={cy} r="2.1" fill={color} />
      </g>
    </g>
  );
}

function SchoolLabel({ time, content, next = false }: { time: number; content: Foundation; next?: boolean }) {
  const city = next ? content.newcomerCity : content.previousCity;
  const name = next ? content.newcomerName : content.previousName;
  const start = next ? 3.96 : 3.37;
  const opacity = ease(start + .22, start + .57, time);
  return (
    <div className={`fn-note ${next ? "fn-next" : "fn-previous"}`} style={{ opacity }}>
      <small>{next ? "Nuova sede" : content.number === 2 ? "Sede madre" : `Sede n° ${content.number - 1}`}</small>
      <strong>{city || `Sede n° ${content.number - (next ? 0 : 1)}`}</strong>
      {!next && content.previousFame !== undefined && <span>{formatStat(content.previousFame)} di Fama</span>}
      {name && (!next || city) && <span>{name}</span>}
    </div>
  );
}

function Caption({ content, time, still }: { content: Foundation; time: number; still: boolean }) {
  const complete = content.number === COMPLETION;
  const delay = complete ? 6.26 : 4.15;
  const initial = content.stars.length;
  // Lo stemma compare dopo l'accensione delle ultime stelle. Il suo titolo
  // mostra perciò il totale completo già al primo fotogramma.
  const count = complete ? CONSTELLATION_SIZE
    : initial + Math.round((getLitStars(content.number - 1) - initial) * ease(delay + .43, delay + 1.15, time));
  const tally = `${count} stelle su ${CONSTELLATION_SIZE}`;
  const title = content.title.replaceAll("'", "’");
  const sub = still ? title : [title, content.newcomerCity && content.newcomerName, content.newcomerCity].filter(Boolean).join(" · ");
  const reveal = (offset: number) => {
    const opacity = ease(delay + offset, delay + offset + .65, time);
    return { opacity, transform: `translateY(${(1 - opacity) * .32}em)` };
  };
  return (
    <div className={`fn-caption${complete ? " fn-complete" : ""}`}>
      <small style={reveal(0)}>Network delle Onde{complete && `   ·   ${tally}`}</small>
      <strong className={title.length > 39 && !complete ? "fn-long" : undefined} style={reveal(.16)}>
        {complete ? "La costellazione è completa" : title}
      </strong>
      <div style={reveal(.45)}>
        {complete ? sub : tally}
        {content.dropped > 0 && ` · +${formatStat(content.dropped)} sedi fuori dal simbolo`}
        {content.follower && <div>Ti segue {content.follower}</div>}
      </div>
    </div>
  );
}

export function FoundationArt({ content, finished }: { content: Foundation; finished: boolean }) {
  const outlook = useOutlookTheme();
  const time = useMomentTime(finished, outlook, foundationDuration(content.number));
  if (outlook) return null;
  const pan = camera(time);
  const complete = content.number === COMPLETION;
  const still = complete && motionReduced();
  const notes = complete && !still ? 1 - ease(5.47, 6.09, time) : 1;
  const showPrevious = Boolean(content.previousCity || content.previousName);
  return (
    <div className="moment-art fn-scene" aria-hidden="true">
      <svg viewBox="0 0 1200 750" style={{ "--fn-zoom": 1 + phase(1.42, 2.77, time) * .65 } as CSSProperties}>
        <Sky time={time} pan={pan} />
        <Lanterna time={time} />
        <Constellation time={time} content={content} />
        {complete && <OrderSeal time={time} />}
        <Comet time={time} pan={pan} />
        <g opacity={still ? 0 : notes}>
          {showPrevious && <Pointer time={time} school={content.number - 1} next={false} />}
          <Pointer time={time} school={content.number} next />
        </g>
      </svg>
      {notes > 0 && (
        <div className="fn-labels" style={{ opacity: notes }}>
          {showPrevious && <SchoolLabel content={content} time={time} />}
          <SchoolLabel content={content} time={time} next />
        </div>
      )}
      <Caption content={content} time={time} still={still} />
    </div>
  );
}
