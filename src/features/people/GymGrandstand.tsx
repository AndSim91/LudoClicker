import { memo, useLayoutEffect, useRef } from "react";
import { AthleteFigure } from "./AthleteFigure";
import { specialty } from "./athleteEquipment";
import { SportLight } from "./AthleteLights";
import type { GymAthlete } from "./gymRoster";
import { POSES } from "./athletePoses";

function Cheer({ fan, index }: { fan: GymAthlete; index: number }) {
  const kind = specialty(fan.branch) ?? "long";
  const body = kind === "staff" || (kind === "long" && index % 2) ? "win-sky" : "win-v";
  const facing = index % 3 ? 1 : -1;
  const shape = POSES.result(body, 0, facing);
  const [x, y] = shape.blade;
  // Il bastone è alzato sopra la testa. Con le doppie si esulta a braccia aperte.
  const angle = kind === "staff" ? 83 : Math.sign(x) * (10 + index * 7 % 17);
  return (
    <g className="gym-cheer">
      <AthleteFigure x={0} facing={facing} shape={shape} body={body} uniform={fan.uniform} gender={fan.gender} hair={fan.hair} />
      <SportLight kind={kind} x={x} y={y} angle={angle} color={fan.saber} hilt={fan.hilt} twoHands={body === "win-sky"} />
      {kind === "dual" && shape.fist && (
        <SportLight kind="dual" x={shape.fist[0]} y={shape.fist[1]} angle={-angle} color={fan.saber} hilt={fan.hilt} />
      )}
    </g>
  );
}

function fanId(fan: GymAthlete) {
  return `gym-fan-${fan.uniform.replace("#", "")}-${fan.hair ?? "plain"}`;
}

// Due file statiche nello stesso SVG, disegnate dal motore comune. Ogni settore
// mostra una fascia dell'immagine, senza clonare tutti i nodi di ogni atleta.
const PITCH = 14;
const MARGIN = 40; // spazio per le lame oltre il primo e l'ultimo posto
const ROW = 2 * MARGIN;

export const SpectatorLibrary = memo(function SpectatorLibrary({ audience }: { audience: GymAthlete[] }) {
  const drawing = useRef<SVGSVGElement>(null);
  const strip = useRef<SVGGElement>(null);
  const width = audience.length * PITCH + 2 * MARGIN;
  const height = 2 * ROW;

  useLayoutEffect(() => {
    const source = drawing.current!;
    const group = strip.current!;
    // Un SVG esterno al documento non eredita la luce e i contorni della sala.
    const style = getComputedStyle(source.parentElement!);
    for (const key of ["--kit-edge", "--kit-light"]) source.style.setProperty(key, style.getPropertyValue(key));
    const svg = new XMLSerializer().serializeToString(source);
    const href = "data:image/svg+xml," + encodeURIComponent(svg);
    if (group.firstElementChild?.getAttribute("href") === href) return;
    // WebKit non aggiorna le copie <use> se cambia solo l’href dell’immagine.
    // Inseriamo quindi l’immagine già completa nel gruppo condiviso.
    const image = document.createElementNS("http://www.w3.org/2000/svg", "image");
    image.setAttribute("width", String(width));
    image.setAttribute("height", String(height));
    image.setAttribute("href", href);
    group.replaceChildren(image);
  }, [audience, width, height]);

  return (
    <defs>
      <svg ref={drawing} width={width} height={height} viewBox={`-${MARGIN} -${MARGIN} ${width} ${height}`}>
        <defs>
          {[...new Map(audience.map(fan => [fanId(fan), fan])).entries()].map(([id, fan]) => (
            <g key={id} id={id}>
              <AthleteFigure x={0} facing={1} shape={POSES.foldArms()} uniform={fan.uniform} gender={fan.gender} hair={fan.hair} />
            </g>
          ))}
        </defs>
        {[false, true].map((active) => (
          <g transform={`translate(0 ${active ? ROW : 0})`} key={String(active)}>
            {audience.map((fan, i) => {
              const raised = active && [1, 5, 8, 14].includes(i % 17);
              const scale = raised ? .43 : .53 + (i * 3 % 5) * .018;
              return (
                <g key={i} opacity={raised ? .86 : .74}
                  transform={`translate(${(i + .5) * PITCH} ${i * 7 % 5 - 4}) scale(${scale}) translate(0 -96)`}>
                  {raised ? <Cheer fan={fan} index={i} /> : <use href={`#${fanId(fan)}`} />}
                </g>
              );
            })}
          </g>
        ))}
      </svg>
      <g ref={strip} id="gym-audience" transform={`translate(${-MARGIN} ${-MARGIN})`} />
      <linearGradient id="gym-stands" x2="0" y2="1">
        <stop stopColor="#0d2940" /><stop offset=".55" stopColor="#091c2e" /><stop offset="1" stopColor="#041224" />
      </linearGradient>
      <linearGradient id="gym-railing" x2="0" y2="1">
        <stop stopColor="#397598" /><stop offset=".19" stopColor="#0a314f" /><stop offset="1" stopColor="#02091a" />
      </linearGradient>
    </defs>
  );
}, ({ audience: a }, { audience: b }) => a === b || (a.length === b.length && a.every((fan, i) => {
  // Un nuovo iscritto può ricalcolare i posti senza cambiare il disegno delle due file.
  const next = b[i];
  return fan.uniform === next.uniform && fan.gender === next.gender && fan.hair === next.hair &&
    fan.branch === next.branch && fan.saber === next.saber && fan.hilt === next.hilt;
})));

export function StandRow({ x, y, width, scale = 1, cheer = false, offset = 0, seats }: {
  x: number; y: number; width: number; scale?: number; cheer?: boolean; offset?: number; seats: number;
}) {
  const span = width / scale;
  const copies = seats > 0 ? Math.ceil((span / PITCH + offset) / seats) : 0;
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <rect y="-11" width={span} height="24" fill="url(#gym-stands)" />
      <svg y="-29" width={span} height="40" overflow="hidden">
        {Array.from({ length: copies }, (_, i) =>
          <use key={i} href="#gym-audience" x={(i * seats - offset) * PITCH} y={cheer ? 29 - ROW : 29} />)}
      </svg>
      <rect y="11" width={span} height="3" fill="url(#gym-railing)" />
      <path d={`M0 10h${span}`} stroke="#65deed" strokeOpacity=".53" />
      <path d={`M0 12h${span}`} stroke="#ffbf5d" strokeDasharray="5 23 1 11 2 14" opacity=".82" />
    </g>
  );
}
