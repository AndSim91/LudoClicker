import { memo, useLayoutEffect, useMemo, useRef } from "react";
import { SpectatorFigure } from "./SpectatorFigure";
import { specialty } from "./athleteEquipment";
import { SportLight } from "./AthleteLights";
import { sameSpectatorLook, type GymAthlete } from "./gymRoster";
import { POSES } from "./athletePoses";

const folded = POSES.foldArms();
const raisedSeats = new Set([1, 5, 8, 14]);
const cheers = (index: number) => raisedSeats.has(index % 17);

// Solo chi esulta mostra le luci. Il cambio di arma negli altri posti
// non modifica il disegno né richiede una nuova immagine delle tribune.
function sameFan(fan: GymAthlete, next: GymAthlete, index: number) {
  return sameSpectatorLook(fan, next) &&
    (!cheers(index) || (specialty(fan.branch) === specialty(next.branch) &&
      fan.saber === next.saber && fan.hilt === next.hilt));
}

const Cheer = memo(function Cheer({ fan, index }: { fan: GymAthlete; index: number }) {
  const kind = specialty(fan.branch) ?? "long";
  const body = kind === "staff" || (kind === "long" && index % 2) ? "win-sky" : "win-v";
  const facing = index % 3 ? 1 : -1;
  const shape = useMemo(() => POSES.result(body, 0, facing), [body, facing]);
  const [x, y] = shape.blade;
  // Il bastone è alzato sopra la testa. Con le doppie si esulta a braccia aperte.
  const angle = kind === "staff" ? 83 : Math.sign(x) * (10 + index * 7 % 17);
  return (
    <g className="gym-cheer">
      <SpectatorFigure x={0} facing={facing} shape={shape} body={body} uniform={fan.uniform} gender={fan.gender} hair={fan.hair} />
      <SportLight kind={kind} x={x} y={y} angle={angle} color={fan.saber} hilt={fan.hilt} twoHands={body === "win-sky"} />
      {kind === "dual" && shape.fist && (
        <SportLight kind="dual" x={shape.fist[0]} y={shape.fist[1]} angle={-angle} color={fan.saber} hilt={fan.hilt} />
      )}
    </g>
  );
}, (a, b) => a.index === b.index && sameFan(a.fan, b.fan, a.index));

function fanId(fan: GymAthlete) {
  return `gym-fan-${fan.uniform.replace("#", "")}-${fan.hair ?? "plain"}`;
}

// Ogni settore usa solo la propria fila. Le due immagini mantengono lo
// stesso sistema di coordinate per non spostare i dettagli fra pixel fisici.
const PITCH = 14;
const MARGIN = 40; // spazio per le lame oltre il primo e l'ultimo posto
const ROW = 2 * MARGIN;

export const SpectatorLibrary = memo(function SpectatorLibrary({ audience }: { audience: GymAthlete[] }) {
  const drawing = useRef<SVGSVGElement>(null);
  const quiet = useRef<SVGGElement>(null);
  const cheering = useRef<SVGGElement>(null);
  const width = audience.length * PITCH + 2 * MARGIN;
  const height = 2 * ROW;

  useLayoutEffect(() => {
    const source = drawing.current!;
    const [figures, stillRow, cheerRow] = source.children;
    // Un SVG esterno al documento non eredita la luce e i contorni della sala.
    const style = getComputedStyle(source.parentElement!);
    for (const key of ["--kit-edge", "--kit-light"]) source.style.setProperty(key, style.getPropertyValue(key));
    const snapshot = source.cloneNode(false) as SVGSVGElement;
    snapshot.append(figures.cloneNode(true));
    const serializer = new XMLSerializer();
    function publish(group: SVGGElement, row: Element) {
      const copy = row.cloneNode(true);
      snapshot.append(copy);
      const href = "data:image/svg+xml," + encodeURIComponent(serializer.serializeToString(snapshot));
      snapshot.removeChild(copy);
      if (group.firstElementChild?.getAttribute("href") === href) return;
      // WebKit aggiorna le copie <use> solo sostituendo l'intera immagine.
      const image = document.createElementNS("http://www.w3.org/2000/svg", "image");
      image.setAttribute("width", String(width));
      image.setAttribute("height", String(height));
      image.setAttribute("href", href);
      group.replaceChildren(image);
    }
    publish(quiet.current!, stillRow);
    publish(cheering.current!, cheerRow);
  }, [audience, width, height]);

  return (
    <defs>
      <svg ref={drawing} width={width} height={height} viewBox={`-${MARGIN} -${MARGIN} ${width} ${height}`}>
        <defs>
          {[...new Map(audience.map(fan => [fanId(fan), fan])).entries()].map(([id, fan]) => (
            <g key={id} id={id}>
              <SpectatorFigure x={0} facing={1} shape={folded} uniform={fan.uniform} gender={fan.gender} hair={fan.hair} />
            </g>
          ))}
        </defs>
        {[false, true].map((active) => (
          <g transform={`translate(0 ${active ? ROW : 0})`} key={String(active)}>
            {audience.map((fan, i) => {
              const raised = active && cheers(i);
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
      <g ref={quiet} id="gym-audience-rest" transform={`translate(${-MARGIN} ${-MARGIN})`} />
      <g ref={cheering} id="gym-audience" transform={`translate(${-MARGIN} ${-MARGIN})`} />
      <linearGradient id="gym-stands" x2="0" y2="1">
        <stop stopColor="#0d2940" /><stop offset=".55" stopColor="#091c2e" /><stop offset="1" stopColor="#041224" />
      </linearGradient>
      <linearGradient id="gym-railing" x2="0" y2="1">
        <stop stopColor="#397598" /><stop offset=".19" stopColor="#0a314f" /><stop offset="1" stopColor="#02091a" />
      </linearGradient>
    </defs>
  );
}, ({ audience: a }, { audience: b }) => a === b || (a.length === b.length && a.every((fan, i) => sameFan(fan, b[i], i))));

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
          <use key={i} href={cheer ? "#gym-audience" : "#gym-audience-rest"} x={(i * seats - offset) * PITCH} y={cheer ? 29 - ROW : 29} />)}
      </svg>
      <rect y="11" width={span} height="3" fill="url(#gym-railing)" />
      <path d={`M0 10h${span}`} stroke="#65deed" strokeOpacity=".53" />
      <path d={`M0 12h${span}`} stroke="#ffbf5d" strokeDasharray="5 23 1 11 2 14" opacity=".82" />
    </g>
  );
}
