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

// Le gradinate riutilizzano due file di iscritti. Si sposta l'inizio di
// ciascun settore per distribuire in modo irregolare le luci sugli spalti.
export function SpectatorLibrary({ audience, cheering = false }: { audience: GymAthlete[]; cheering?: boolean }) {
  return (
    <defs>
      {[...new Map(audience.map(fan => [fanId(fan), fan])).entries()].map(([id, fan]) => (
        <g key={id} id={id}>
          <AthleteFigure x={0} facing={1} shape={POSES.foldArms()} uniform={fan.uniform} gender={fan.gender} hair={fan.hair} />
        </g>
      ))}
      {(cheering ? [false, true] : [false]).map((active) => (
        <g id={active ? "gym-supporters" : "gym-stalls"} key={String(active)}>
          {audience.map((fan, i) => {
            const raised = active && [1, 5, 8, 14].includes(i % 17);
            const scale = raised ? .43 : .53 + (i * 3 % 5) * .018;
            return (
              <g key={i} opacity={raised ? .86 : .74}
                transform={`translate(${7 + i * 14} ${i * 7 % 5 - 4}) scale(${scale}) translate(0 -96)`}>
                {raised ? <Cheer fan={fan} index={i} /> : <use href={`#${fanId(fan)}`} />}
              </g>
            );
          })}
        </g>
      ))}
      <linearGradient id="gym-stands" x2="0" y2="1">
        <stop stopColor="#0d2940" /><stop offset=".55" stopColor="#091c2e" /><stop offset="1" stopColor="#041224" />
      </linearGradient>
      <linearGradient id="gym-railing" x2="0" y2="1">
        <stop stopColor="#397598" /><stop offset=".19" stopColor="#0a314f" /><stop offset="1" stopColor="#02091a" />
      </linearGradient>
    </defs>
  );
}

export function StandRow({ x, y, width, scale = 1, cheer = false, offset = 0, seats }: {
  x: number; y: number; width: number; scale?: number; cheer?: boolean; offset?: number; seats: number;
}) {
  const span = width / scale;
  const copies = seats > 0 ? Math.ceil((span / 14 + offset) / seats) : 0;
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <rect y="-11" width={span} height="24" fill="url(#gym-stands)" />
      <svg y="-29" width={span} height="40" overflow="hidden">
        {Array.from({ length: copies }, (_, i) =>
          <use key={i} href={cheer ? "#gym-supporters" : "#gym-stalls"} x={(i * seats - offset) * 14} y="29" />)}
      </svg>
      <rect y="11" width={span} height="3" fill="url(#gym-railing)" />
      <path d={`M0 10h${span}`} stroke="#65deed" strokeOpacity=".53" />
      <path d={`M0 12h${span}`} stroke="#ffbf5d" strokeDasharray="5 23 1 11 2 14" opacity=".82" />
    </g>
  );
}
