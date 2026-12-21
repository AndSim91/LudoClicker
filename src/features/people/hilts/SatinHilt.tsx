import { memo, useId, type ReactNode } from "react";
import type { HiltId } from "../../../content/hilts";
import { HILT_FRONT, HILT_REAR, type SceneWeapon } from "../athleteEquipment";
import { drawHilt } from "./hiltDesigns";
import type { Metal } from "./hiltMetals";

// Un solo insieme di stop per metallo. Ogni pezzo ne adatta la larghezza e,
// sul pomolo ruotato, inverte il gradiente per mantenere la luce dallo stesso lato.
function materials(prefix: string) {
  const sources = new Map<Metal, string>();
  const gradients = new Map<string, ReactNode>();
  function paint(metal: Metal, width: number, reverse = false, center = 0) {
    let source = sources.get(metal);
    if (!source) {
      source = prefix + "-" + sources.size;
      sources.set(metal, source);
      gradients.set(source, <linearGradient key={source} id={source}>
        {metal.map(([offset, color]) => <stop key={offset} offset={offset} stopColor={color} />)}
      </linearGradient>);
    }
    const half = reverse ? -width / 2 : width / 2;
    const id = source + "-" + half + "-" + center;
    if (!gradients.has(id)) {
      gradients.set(id, <linearGradient key={id} id={id} href={`#${source}`} gradientUnits="userSpaceOnUse"
        x1={center - half} x2={center + half} y1={0} y2={0} />);
    }
    return `url(#${id})`;
  }
  return { paint, gradients };
}

function hiltParts(kind: SceneWeapon, paint: ReturnType<typeof materials>["paint"]) {
  const short = kind === "dual";
  const front = -HILT_FRONT[kind];
  const rear = HILT_REAR[kind];
  const mid = (front + rear) / 2;
  const scale = short ? .83 : 1;

  function body({ main, outline }: { main: Metal; outline: Metal }, inset: number) {
    return <rect x={-1.85} y={front + scale * inset} width={3.7} height={rear - front - 2 * scale * inset} rx={.42}
      fill={paint(main, 4.25)} stroke={paint(outline, 4.25)} strokeWidth={.55} />;
  }
  function tools(reverse: boolean) {
    function band(y: number, width: number, height: number, metal: Metal, round = .22) {
      return <rect x={-width / 2} y={y - height / 2} rx={Math.min(round, height / 2)} width={width}
        height={height} fill={paint(metal, width, reverse)} />;
    }
    function shape(d: string, width: number, fill: Metal | null, stroke: Metal, weight: number) {
      return <path d={d} fill={fill ? paint(fill, width, reverse) : "none"} stroke={paint(stroke, width, reverse)}
        strokeWidth={weight} strokeLinejoin="round" strokeLinecap="round" />;
    }
    const icon = (metal: Metal) => paint(metal, 24, reverse, 12);
    return { band, shape, icon };
  }
  const top = tools(false);
  const bottom = tools(true);
  function pair(y: number, width: number, height: number, metal: Metal, round?: number) {
    return <>
      {top.band(front + scale * y, width, scale * height, metal, round)}
      {top.band(rear - scale * y, width, scale * height, metal, round)}
    </>;
  }
  type End = (tools: typeof top) => ReactNode;
  function ends(emitter: End, pommel: End = emitter) {
    return <>
      <g transform={`translate(0 ${front}) scale(1 ${scale})`}>{emitter(top)}</g>
      <g transform={`translate(0 ${rear}) rotate(180) scale(1 ${scale})`}>
        {kind === "staff" ? emitter(bottom) : pommel(bottom)}
      </g>
    </>;
  }
  return { ...top, body, ends, pair, short, mid };
}

export type HiltParts = ReturnType<typeof hiltParts>;
export type HiltEnd = Parameters<HiltParts["ends"]>[0];

// La posizione della mano cambia a ogni fotogramma, la geometria dell'elsa resta stabile.
export const SatinHilt = memo(function SatinHilt({ kind, hilt }: { kind: SceneWeapon; hilt: HiltId }) {
  const { paint, gradients } = materials(useId());
  const parts = drawHilt(hilt, hiltParts(kind, paint));
  return <><defs>{Array.from(gradients.values())}</defs>{parts}</>;
});
